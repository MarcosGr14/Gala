import { describe, expect, it, vi } from "vitest";
import worker from "../cloud/worker.js";
import { createHash } from "node:crypto";
import { DATA_TABLES } from "../src/data/catalog.js";
import { decodeCloudArchive, encodeCloudArchive } from "../src/services/cloudArchiveCodec.js";
import { mergeCloudArchives } from "../src/services/cloudSync.js";
import { PUBLIC_GALA_TABLES } from "../src/services/cloudArchiveCodec.js";

const empty = () => Object.fromEntries(DATA_TABLES.map((table) => [table, []]));

describe("Private Gala archive", () => {
  it("round trips collections and only uploads tables that changed", async () => {
    const archive = empty();
    archive.songs.push({ id: "song", title: "한글 · 🎵" });
    const first = await encodeCloudArchive(archive);
    expect(await decodeCloudArchive(first.manifest, first.blobs)).toEqual(archive);
    archive.songs.push({ id: "song2", title: "Blue" });
    const next = await encodeCloudArchive(archive, first.manifest);
    expect(Object.keys(next.blobs)).toEqual([next.manifest.songs]);
    await expect(decodeCloudArchive(next.manifest, first.blobs)).rejects.toThrow();
  });

  it("keeps distinct edits and stops on conflicting changes", () => {
    const base = empty();
    base.songs = [{ id: "a", title: "Original" }, { id: "b", title: "Other" }];
    const local = structuredClone(base);
    const remote = structuredClone(base);
    local.songs[0].title = "Laptop";
    remote.songs[1].title = "Phone";
    expect(mergeCloudArchives(base, local, remote).songs.map((row) => row.title)).toEqual(["Laptop", "Phone"]);
    remote.songs[0].title = "Competing";
    expect(() => mergeCloudArchives(base, local, remote)).toThrow(/same entry/);
    expect(local.songs[0].title).toBe("Laptop");
    expect(remote.songs[0].title).toBe("Competing");
  });

  it("denies both assets and database access until private sign-in is configured", async () => {
    const assets = vi.fn();
    const database = vi.fn();
    const env = { ASSETS: { fetch: assets }, GALA_DB: { withSession: database } };
    for (const path of ["/", "/api/gala/archive"]) {
      const response = await worker.fetch(new Request("https://gala.example" + path), env);
      expect(response.status).toBe(403);
    }
    expect(assets).not.toHaveBeenCalled();
    expect(database).not.toHaveBeenCalled();
  });

  it("requires the correct dedicated credentials before serving private assets", async () => {
    const password = "fixture-only";
    const fetch = vi.fn(async () => new Response("private"));
    const env = {
      ASSETS: { fetch },
      GALA_ADMIN_DIGEST: createHash("sha256").update(password).digest("hex"),
    };
    const url = "https://gala.example/";
    const attempt = (value) => worker.fetch(new Request(url, {
      headers: { Authorization: "Basic " + btoa(value) },
    }), env);
    expect((await attempt("gala:wrong")).status).toBe(401);
    expect((await attempt("other:" + password)).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
    const allowed = await attempt("gala:" + password);
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get("Cache-Control")).toBe("private, no-store");
    expect(fetch.mock.calls[0][0].headers.has("Authorization")).toBe(false);
  });

  it("serves only public collections and requires a signed session for administration", async () => {
    const base = "https://gala.example";
    const password = "x".repeat(43);
    const data = empty();
    data.auditLog.push({ id: "private-audit" });
    data.nominations.push({ id: "private-nomination" });
    const archive = await encodeCloudArchive(data);
    const bind = vi.fn((manifest) => ({
      all: async () => ({ results: [...new Set(Object.values(JSON.parse(manifest)))].map((digest) => ({ digest, payload: archive.blobs[digest] })) }),
    }));
    const env = {
      GALA_UNIFIED: "true",
      GALA_ADMIN_DIGEST: createHash("sha256").update(password).digest("hex"),
      GALA_DB: { withSession: () => ({
        prepare: (sql) => sql.startsWith("SELECT revision")
          ? { first: async () => ({ revision: 1, manifest: JSON.stringify(archive.manifest) }) }
          : { bind },
      }) },
    };
    const request = (path, options) => worker.fetch(new Request(base + "/api/gala/" + path, options), env);
    const publicResult = await request("public");
    const publicData = await publicResult.json();
    expect(Object.keys(publicData.manifest)).toEqual(PUBLIC_GALA_TABLES);
    expect(publicData.blobs[archive.manifest.auditLog]).toBeUndefined();
    expect(publicData.blobs[archive.manifest.nominations]).toBeUndefined();
    expect((await request("public", {
      headers: { "If-None-Match": 'W/"public-1"' },
    })).status).toBe(304);
    expect((await request("public", { method: "PUT" })).status).toBe(405);
    expect((await request("archive")).status).toBe(401);
    const login = (origin, key) => request("login", {
      method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ password: key }),
    });
    expect((await login("https://other.example", password)).status).toBe(403);
    expect((await login(base, "bad")).status).toBe(401);
    const session = (await login(base, password)).headers.get("Set-Cookie");
    expect(session).toMatch(/HttpOnly; Secure; SameSite=Strict/);
    const headers = { Cookie: session.split(";")[0] };
    expect(await (await request("session", { headers })).json()).toEqual({ admin: true });
    expect((await request("archive", { headers })).status).toBe(200);
    headers.Cookie += "x";
    expect((await request("archive", { headers })).status).toBe(401);
  });
});
