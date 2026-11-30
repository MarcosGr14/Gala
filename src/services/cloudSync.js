import { liveQuery } from "dexie";
import { DATA_TABLES } from "../data/catalog.js";
import { createBackup, downloadJson, prepareBackup } from "./backupService.js";
import { loadSnapshot } from "./entityService.js";
import { generateId } from "../utils/helpers.js";
import { CLOUD_ARCHIVE_PATH, decodeCloudArchive, encodeCloudArchive } from "./cloudArchiveCodec.js";

const stateId = "cloud-head";
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function mergeCloudArchives(base, local, remote) {
  const merged = {};
  for (const table of DATA_TABLES) {
    const originals = new Map(base[table].map((row) => [row.id, row]));
    const localRows = new Map(local[table].map((row) => [row.id, row]));
    const remoteRows = new Map(remote[table].map((row) => [row.id, row]));
    const ids = new Set([...originals.keys(), ...localRows.keys(), ...remoteRows.keys()]);
    merged[table] = [];
    for (const id of ids) {
      const previous = originals.get(id);
      const left = localRows.get(id);
      const right = remoteRows.get(id);
      if (same(left, right) || same(right, previous)) {
        if (left) merged[table].push(left);
      } else if (same(left, previous)) {
        if (right) merged[table].push(right);
      } else {
        throw new Error("Both devices edited the same entry. Your local changes are still saved.");
      }
    }
    merged[table].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  }
  const slots = new Set();
  for (const award of merged.awardResults) {
    const key = JSON.stringify([award.seasonId, award.categoryId, award.slot || ""]);
    if (slots.has(key)) throw new Error("The devices saved competing results for the same award slot.");
    slots.add(key);
  }
  try {
    prepareBackup({ schemaVersion: 4, ...merged });
  } catch {
    throw new Error("The combined changes could not be validated. Your local changes are still saved.");
  }
  return merged;
}

async function pull(state) {
  const response = await fetch(CLOUD_ARCHIVE_PATH, {
    cache: "no-store",
    headers: state ? { "If-None-Match": `"${state.revision}"` } : {},
  });
  if (response.status === 304) return state;
  if (!response.ok) throw new Error("Cloud sync unavailable. Your device keeps its local copy.");
  const archive = await response.json();
  if (archive.revision === 0) throw new Error("The private cloud archive is waiting for its initial import.");
  const data = await decodeCloudArchive(archive.manifest, archive.blobs);
  prepareBackup({ schemaVersion: 4, ...data });
  return { id: stateId, revision: archive.revision, manifest: archive.manifest, data };
}

async function push(state, data) {
  const update = await encodeCloudArchive(data, state.manifest);
  if (!Object.keys(update.blobs).length) return state;
  const response = await fetch(CLOUD_ARCHIVE_PATH, {
    method: "PUT",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ revision: state.revision, ...update }),
  });
  if (response.status === 409) return null;
  if (!response.ok) throw new Error("Changes are saved on this device. Cloud sync will retry.");
  const { revision } = await response.json();
  return { id: stateId, revision, manifest: update.manifest, data };
}

async function install(database, oldLocal, state, recover = false) {
  return database.transaction("rw", [...DATA_TABLES, "syncState", "restorePoints"].map((name) => database.table(name)), async () => {
    const latest = await loadSnapshot(database);
    const currentState = await database.table("syncState").get(stateId);
    if ((currentState?.revision || 0) > state.revision || !same(oldLocal, latest)) return false;
    if (recover) await database.restorePoints.add({
      id: generateId("restore"),
      createdAt: new Date().toISOString(),
      data: { schemaVersion: 4, ...latest },
    });
    for (const table of DATA_TABLES) {
      if (same(latest[table], state.data[table])) continue;
      const current = new Map(latest[table].map((row) => [row.id, row]));
      const next = new Set(state.data[table].map((row) => row.id));
      const changed = state.data[table].filter((row) => !same(row, current.get(row.id)));
      const removed = [...current.keys()].filter((id) => !next.has(id));
      if (changed.length) await database.table(table).bulkPut(changed);
      if (removed.length) await database.table(table).bulkDelete(removed);
    }
    await database.table("syncState").put(state);
    return true;
  });
}

export async function startCloudSync(database, statusElement) {
  const message = document.createElement("span");
  const recover = document.createElement("button");
  recover.type = "button";
  recover.className = "text-link";
  recover.textContent = "Save local copy and load cloud";
  recover.hidden = true;
  statusElement.replaceChildren(message, recover);

  let running = false, timer, conflict = false;
  const schedule = (delay = 900) => {
    clearTimeout(timer);
    timer = setTimeout(sync, delay);
  };
  function refresh() {
    window.dispatchEvent(new Event("catalog-changed"));
  }
  async function sync() {
    if (running || conflict) return;
    running = true;
    try {
      const [state, local] = await database.transaction("r", [...DATA_TABLES, "syncState"].map((name) => database.table(name)), () => Promise.all([
        database.table("syncState").get(stateId),
        loadSnapshot(database),
      ]));
      const remote = await pull(state);
      if (!state && DATA_TABLES.some((table) => local[table].length))
        throw new Error("A local archive exists without a cloud sync baseline.");
      const pending = state && !same(state.data, local);
      let next = remote;
      if (pending) {
        let combined;
        try {
          combined = remote === state ? local : mergeCloudArchives(state.data, local, remote.data);
        } catch (error) {
          conflict = true;
          recover.hidden = false;
          throw error;
        }
        next = await push(remote, combined);
      }
      if (!next || (next !== state && !await install(database, local, next))) {
        schedule();
        return;
      }
      message.textContent = "Cloud archive · Synced";
      if (!same(local, next.data)) refresh();
    } catch (error) {
      message.textContent = error.message;
    } finally {
      running = false;
    }
  }
  recover.onclick = async () => {
    if (!conflict || running || !window.confirm("Download your local changes and open the latest cloud archive?")) return;
    running = true;
    try {
      const local = await loadSnapshot(database);
      const remote = await pull();
      downloadJson(await createBackup(database), "gala-local-changes.json");
      if (!await install(database, local, remote, true)) throw new Error("The local archive changed. Try again.");
      conflict = false;
      recover.hidden = true;
      message.textContent = "Cloud archive · Synced";
      refresh();
    } catch (error) {
      message.textContent = error.message;
    } finally {
      running = false;
    }
  };

  await sync();
  liveQuery(() => loadSnapshot(database)).subscribe({ next: () => schedule(), error: () => schedule(5000) });
  setInterval(() => {
    if (!document.hidden) schedule();
  }, 20_000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) schedule(0);
  });
  window.addEventListener("online", () => schedule(0));
}
