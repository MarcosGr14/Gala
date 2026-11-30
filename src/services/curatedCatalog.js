import { DATA_TABLES } from "../data/catalog.js";
import { generateId } from "../utils/helpers.js";
import { createIndex, winnerRefs } from "./entityService.js";

const tables = ["groups", "idols", "agencies", "albums", "songs", "musicVideos", "performances", "outfits", "dramas", "documentaries", "memberships"];
const key = (value) => String(value || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const videoId = (value) => String(value || "").match(/[?&]v=([\w-]{11})|youtu\.be\/([\w-]{11})/)?.slice(1).find(Boolean);
const references = new Set(["artistIds", "groupIds", "actorIds", "directorIds", "agencyIds", "songIds", "albumId", "songId", "musicVideoId", "idolId", "groupId", "parentGroupId", "dramaId"]);

export async function applyCuratedCatalog(database, additions) {
  return database.transaction("rw", [...DATA_TABLES.map((table) => database.table(table)), database.restorePoints], async () => {
    const index = createIndex(Object.fromEntries(await Promise.all(
      DATA_TABLES.map(async (table) => [table, await database.table(table).toArray()]),
    )));
    const aliases = new Map();
    const remap = (id) => aliases.get(id) || id;
    const artistKey = (ids) => ids?.map(remap).sort().join("|") || "";
    const planned = [];

    for (const table of tables) {
      for (const entry of additions[table] || []) {
        const { matchIds = [], ...record } = entry;
        const rows = index[table];
        const name = (row) => key(row.stageName || row.name || row.title || row.eventName);
        const existing = rows.get(record.id) || matchIds.map((id) => rows.get(id)).find(Boolean) ||
          [...rows.values()].find((row) => {
            if (record.spotifyUrl && record.spotifyUrl === row.spotifyUrl) return true;
            if (["musicVideos", "performances"].includes(table) &&
                videoId(record.videoUrl) && videoId(record.videoUrl) === videoId(row.videoUrl)) return true;
            if (table === "memberships") return row.idolId === remap(record.idolId) && row.groupId === remap(record.groupId);
            if (table === "documentaries" && record.dramaId && row.dramaId) return row.dramaId === remap(record.dramaId);
            if (name(row) !== name(record)) return false;
            if (table === "songs" || table === "albums") return artistKey(record.artistIds) === artistKey(row.artistIds);
            if (table === "outfits") return record.groupId
              ? row.groupId === remap(record.groupId)
              : row.idolId === remap(record.idolId);
            return ["groups", "idols", "agencies", "dramas", "documentaries"].includes(table);
          });
        if (existing) aliases.set(record.id, existing.id);
        planned.push({ table, record, existing });
      }
    }

    for (const { table, record, existing } of planned) {
      for (const field of references) {
        if (Array.isArray(record[field])) record[field] = record[field].map(remap);
        else if (record[field]) record[field] = remap(record[field]);
      }
      const resolved = { ...record, id: remap(record.id) };
      if (existing) {
        const patch = Object.fromEntries(Object.entries(resolved).filter(([field, value]) =>
          field !== "id" && value != null && value !== "" &&
          (existing[field] == null || existing[field] === "" ||
            (Array.isArray(existing[field]) && existing[field].length === 0) ||
            (field === "coverImage" && resolved.spotifyUrl && /(?:img\.youtube\.com|i\.ytimg\.com)/.test(existing[field]))
          ),
        ));
        if (Object.keys(patch).length) await database.table(table).update(existing.id, patch);
      } else {
        await database.table(table).add(resolved);
      }
    }

    // A previous importer saved the official audio as both a second song and a
    // music video. The curated song retains the audio link alongside the real MV.
    const duplicateId = "song_f7191edf-2dfd-4158-8d2f-19917e27288c";
    const audioId = "musicVideo_a8cf6381-bf11-4bd8-8abe-f48b5918aa67";
    const canonical = await database.songs.get("song_notion_blue_valentine_nmixx");
    const duplicate = index.songs.get(duplicateId);
    const audio = index.musicVideos.get(audioId);
    const protectedIds = new Set([duplicateId, audioId]);
    const used = [...index.awardResults.values()].some((award) => winnerRefs(award).some((ref) => protectedIds.has(ref.id))) ||
      [...index.nominations.values()].some((nomination) => protectedIds.has(nomination.entityId)) ||
      tables.some((table) => [...index[table].values()].some((row) =>
        !protectedIds.has(row.id) && [...references].some((field) =>
          Array.isArray(row[field]) ? row[field].some((id) => protectedIds.has(id)) : protectedIds.has(row[field]),
        ),
      ));
    if (canonical && duplicate && audio && !used &&
        key(duplicate.title) === key(canonical.title) && artistKey(duplicate.artistIds) === artistKey(canonical.artistIds) &&
        duplicate.musicVideoId === audioId && audio.songId === duplicateId && videoId(audio.videoUrl) === "TLftyCObb_E" &&
        !duplicate.description && !duplicate.albumId && !duplicate.releaseDate &&
        !duplicate.spotifyUrl && !duplicate.isBside && !duplicate.isOST && !duplicate.archivedAt &&
        !audio.description && !audio.concept && !audio.releaseDate &&
        canonical.sourceLinks?.some((link) => videoId(link.url) === "TLftyCObb_E")) {
      await database.restorePoints.add({
        id: generateId("restore"),
        createdAt: new Date().toISOString(),
        data: {
          schemaVersion: 4,
          ...Object.fromEntries(DATA_TABLES.map((table) => [table, [...index[table].values()]])),
        },
      });
      await database.musicVideos.delete(audioId);
      await database.songs.delete(duplicateId);
    }
  });
}

export async function mergeCuratedCatalog(database) {
  const base = import.meta.env?.BASE_URL || "/";
  const response = await fetch(`${base}curated-catalog.json`);
  if (!response.ok) throw new Error(`Could not load curated catalog (${response.status}).`);
  await applyCuratedCatalog(database, await response.json());
}
