import { createGalaSession, expiredGalaSession, verifyAccess, verifyGalaSession } from "./access.js";
import {
  CLOUD_ARCHIVE_PATH, PUBLIC_GALA_PATH, PUBLIC_GALA_TABLES, GALA_SESSION_PATH, GALA_LOGIN_PATH,
  isCloudManifest, isDigest, MAX_CLOUD_ARCHIVE_BYTES, MAX_CLOUD_TABLE_BYTES,
} from "../src/services/cloudArchiveCodec.js";

const json = (data, status = 200) => Response.json(data, {
  status,
  headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
});
const latest = "SELECT revision, manifest FROM gala_archive_revisions ORDER BY revision DESC LIMIT 1";

async function readBody(request, limit = MAX_CLOUD_ARCHIVE_BYTES) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing archive body.");
  const decoder = new TextDecoder();
  let text = "", size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error("Archive update is too large.");
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

async function readArchive(database, request, publicOnly = false) {
  const current = await database.prepare(latest).first();
  if (!current) return json({ revision: 0 });
  const etag = publicOnly ? `"public-${current.revision}"` : `"${current.revision}"`;
  const validators = request.headers.get("If-None-Match")?.split(",") || [];
  if (validators.some((tag) => tag.trim().replace(/^W\//, "") === etag)) {
    return new Response(null, { status: 304, headers: { ETag: etag, "Cache-Control": "private, no-store" } });
  }
  const completeManifest = JSON.parse(current.manifest);
  const manifest = publicOnly
    ? Object.fromEntries(PUBLIC_GALA_TABLES.map((table) => [table, completeManifest[table]]))
    : completeManifest;
  const { results } = await database.prepare(
    "SELECT digest, payload FROM gala_archive_blobs WHERE digest IN (SELECT value FROM json_each(?))",
  ).bind(JSON.stringify(manifest)).all();
  const blobs = Object.fromEntries(results.map(({ digest, payload }) => [digest, payload]));
  if (Object.values(manifest).some((digest) => !Object.hasOwn(blobs, digest)))
    return json({ error: "An archive collection is unavailable." }, 503);
  const response = json({ revision: current.revision, manifest, blobs });
  response.headers.set("ETag", etag);
  return response;
}

async function writeArchive(database, request) {
  const origin = new URL(request.url).origin;
  if (request.headers.get("Origin") !== origin ||
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json")
    return json({ error: "Invalid write origin or content type." }, 403);
  let body;
  try {
    body = await readBody(request);
  } catch {
    return json({ error: "Invalid or oversized archive update." }, 400);
  }
  const { revision, manifest, blobs } = body || {};
  if (!Number.isSafeInteger(revision) || revision < 0 || !isCloudManifest(manifest) ||
      !blobs || Array.isArray(blobs) || typeof blobs !== "object") {
    return json({ error: "Invalid archive update." }, 400);
  }
  const digests = new Set(Object.values(manifest));
  const entries = Object.entries(blobs);
  if (entries.some(([digest, payload]) => !isDigest(digest) || !digests.has(digest) ||
      typeof payload !== "string" || payload.length < 20 || payload.length > MAX_CLOUD_TABLE_BYTES))
    return json({ error: "Invalid archive collection." }, 400);

  const current = await database.prepare(latest).first();
  if ((current?.revision || 0) !== revision) return json({ error: "A newer cloud revision exists." }, 409);
  if (current?.manifest === JSON.stringify(manifest)) return json({ revision });

  const commands = entries.map(([digest, payload]) => database.prepare(
    "INSERT OR IGNORE INTO gala_archive_blobs (digest, payload) VALUES (?, ?)",
  ).bind(digest, payload));
  // The revision check runs in the same atomic batch as the insert, so a
  // simultaneous save cannot replace a newer archive.
  commands.push(database.prepare(`
    INSERT INTO gala_archive_revisions (revision, manifest)
    SELECT ?, ?
    WHERE ? = COALESCE((SELECT MAX(revision) FROM gala_archive_revisions), 0)
      AND NOT EXISTS (
        SELECT 1 FROM json_each(?) WHERE value NOT IN (SELECT digest FROM gala_archive_blobs)
      )
  `).bind(revision + 1, JSON.stringify(manifest), revision, JSON.stringify(manifest)));
  const results = await database.batch(commands);
  if (!results.at(-1).meta.changes) return json({ error: "The archive changed or a collection is missing." }, 409);
  return json({ revision: revision + 1 });
}

function challenge(env) {
  if (!/^[a-f0-9]{64}$/.test(env.GALA_ADMIN_DIGEST || ""))
    return json({ error: "Administrator sign-in is being configured." }, 403);
  const response = json({ error: "Gala administrator sign-in required." }, 401);
  response.headers.set("WWW-Authenticate", 'Basic realm="Gala Admin", charset="UTF-8"');
  return response;
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const unified = env.GALA_UNIFIED === "true";
    const publicRead = unified && pathname === PUBLIC_GALA_PATH;
    if (unified && pathname === GALA_SESSION_PATH) {
      if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
      return json({ admin: await verifyGalaSession(request, env) });
    }
    if (unified && pathname === GALA_LOGIN_PATH) {
      const origin = new URL(request.url).origin;
      if (!["POST", "DELETE"].includes(request.method)) return json({ error: "Method not allowed." }, 405);
      if (request.headers.get("Origin") !== origin) return json({ error: "Invalid sign-in origin." }, 403);
      if (request.method === "DELETE") {
        const response = json({ admin: false });
        response.headers.set("Set-Cookie", expiredGalaSession);
        return response;
      }
      if (request.headers.get("Content-Type") !== "application/json")
        return json({ error: "Invalid sign-in request." }, 400);
      let password;
      try {
        password = (await readBody(request, 512))?.password;
      } catch {
        return json({ error: "Invalid sign-in request." }, 400);
      }
      if (!/^[A-Za-z0-9_-]{43}$/.test(password || "") ||
          !await verifyAccess(new Request(request.url, { headers: { Authorization: "Basic " + btoa("gala:" + password) } }), env))
        return json({ error: "Incorrect administrator key." }, 401);
      const response = json({ admin: true });
      response.headers.set("Set-Cookie", await createGalaSession(origin, env));
      return response;
    }
    if (!unified && !await verifyAccess(request, env)) return challenge(env);
    if (unified && pathname === CLOUD_ARCHIVE_PATH && !await verifyGalaSession(request, env))
      return json({ error: "Administrator sign-in required." }, 401);
    if (pathname !== CLOUD_ARCHIVE_PATH && !publicRead) {
      if (pathname.startsWith("/api/")) return json({ error: "Not found." }, 404);
      const headers = new Headers(request.headers);
      headers.delete("Authorization");
      const asset = await env.ASSETS.fetch(new Request(request, { headers }));
      const response = new Response(asset.body, asset);
      if (!unified) response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
    try {
      const database = env.GALA_DB.withSession("first-primary");
      if (request.method === "GET") return await readArchive(database, request, publicRead);
      if (!publicRead && request.method === "PUT") return await writeArchive(database, request);
      return json({ error: "Method not allowed." }, 405);
    } catch (error) {
      console.error("Gala archive operation failed", error.name);
      return json({ error: "The cloud archive is temporarily unavailable." }, 503);
    }
  },
};
