import { readFile, writeFile } from "node:fs/promises";
import { prepareBackup } from "../src/services/backupService.js";
import { encodeCloudArchive } from "../src/services/cloudArchiveCodec.js";

const [filename, destination] = process.argv.slice(2);
if (!filename || !destination)
  throw new Error("Usage: node cloud/prepareSeed.js <backup.json> <new-output.sql>");

const { data } = prepareBackup(await readFile(filename, "utf8"));
for (const rows of Object.values(data))
  rows.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const { manifest, blobs } = await encodeCloudArchive(data);
const empty = "NOT EXISTS (SELECT 1 FROM gala_archive_revisions)";
const insertions = [];
for (const [digest, payload] of Object.entries(blobs)) {
  // Wrangler imports SQL with a 100 KB limit per statement. Initial chunks
  // can resume after interruption and are only assembled in an empty archive.
  insertions.push(`INSERT OR IGNORE INTO gala_archive_blobs (digest, payload) SELECT '${digest}', '' WHERE ${empty};`);
  for (let index = 0; index < payload.length; index += 45_000) {
    const part = payload.slice(index, index + 45_000);
    insertions.push(`UPDATE gala_archive_blobs SET payload = payload || '${part}' WHERE digest = '${digest}' AND length(payload) = ${index} AND ${empty};`);
  }
}
const complete = Object.entries(blobs).map(([hash, value]) => `EXISTS (SELECT 1 FROM gala_archive_blobs WHERE digest = '${hash}' AND length(payload) = ${value.length})`);
insertions.push(`INSERT INTO gala_archive_revisions (revision, manifest) SELECT 1, '${JSON.stringify(manifest)}' WHERE ${empty} AND ${complete.join(" AND ")};`);
await writeFile(destination, insertions.join("\n") + "\n", { flag: "wx", mode: 0o600 });
console.log(`Prepared ${data.awardResults.length} awards for initial import. Keep the generated SQL private.`);
