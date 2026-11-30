import { DATA_TABLES } from "../data/catalog.js";

export const CLOUD_ARCHIVE_PATH = "/api/gala/archive";
export const PUBLIC_GALA_PATH = "/api/gala/public";
export const GALA_SESSION_PATH = "/api/gala/session";
export const GALA_LOGIN_PATH = "/api/gala/login";
export const PUBLIC_GALA_TABLES = DATA_TABLES.filter((table) => !["auditLog", "nominations"].includes(table));
export const MAX_CLOUD_ARCHIVE_BYTES = 8_000_000;
export const MAX_CLOUD_TABLE_BYTES = 1_500_000;
export const isDigest = (value) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);

export function isCloudManifest(manifest, tables = DATA_TABLES) {
  return manifest && Object.keys(manifest).length === tables.length &&
    tables.every((table) => Object.hasOwn(manifest, table) && isDigest(manifest[table]));
}

const encoder = new TextEncoder();

export async function cloudDigest(payload) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(payload));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function base64(bytes) {
  let result = "";
  for (let offset = 0; offset < bytes.length; offset += 8192)
    result += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return btoa(result);
}

export async function encodeCloudArchive(data, previous = {}) {
  const manifest = {};
  const blobs = {};
  for (const table of DATA_TABLES) {
    const text = JSON.stringify(data[table]);
    const digest = await cloudDigest(text);
    manifest[table] = digest;
    if (digest !== previous[table] && !blobs[digest]) {
      const compressed = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
      const payload = base64(new Uint8Array(await new Response(compressed).arrayBuffer()));
      if (payload.length > MAX_CLOUD_TABLE_BYTES)
        throw new Error("A collection is too large to sync. Your archive is still saved locally.");
      blobs[digest] = payload;
    }
  }
  return { manifest, blobs };
}

export async function decodeCloudArchive(manifest, blobs, tables = DATA_TABLES) {
  if (!isCloudManifest(manifest, tables)) throw new Error("Invalid archive manifest.");
  const data = {};
  for (const table of tables) {
    const payload = blobs[manifest[table]];
    if (typeof payload !== "string" || payload.length > MAX_CLOUD_TABLE_BYTES)
      throw new Error("An archive collection is missing or too large.");
    const compressed = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0));
    const text = await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    if (await cloudDigest(text) !== manifest[table]) throw new Error("An archive collection failed verification.");
    data[table] = JSON.parse(text);
    if (!Array.isArray(data[table])) throw new Error("Invalid archive collection.");
  }
  return data;
}
