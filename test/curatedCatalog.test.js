import "fake-indexeddb/auto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { createDatabase } from "../src/data/db.js";
import { createBackup, prepareBackup } from "../src/services/backupService.js";
import { applyCuratedCatalog } from "../src/services/curatedCatalog.js";

const curated = JSON.parse(readFileSync(new URL("../public/curated-catalog.json", import.meta.url)));

it("adds the catalog once, resolves existing artists and keeps awards unchanged", async () => {
  const database = createDatabase("curated-test-" + crypto.randomUUID());
  try {
    await database.open();
    await database.groups.put({ id: "existing-nmixx", name: "NMIXX", type: "gg" });
    const songId = "song_notion_blue_valentine_nmixx";
    await database.songs.put({ id: songId, title: "BLUE VALENTINE", artistIds: ["existing-nmixx"] });
    await database.awardResults.put({
      id: "historical",
      seasonId: "season_2025",
      categoryId: "cat_daesang_soty",
      winnerType: "song",
      winnerIds: [songId],
    });
    const awards = await database.awardResults.toArray();

    await applyCuratedCatalog(database, structuredClone(curated));
    const first = prepareBackup(await createBackup(database)).data;
    await applyCuratedCatalog(database, structuredClone(curated));
    expect(prepareBackup(await createBackup(database)).data).toEqual(first);
    expect(first.awardResults).toEqual(awards);
    const song = first.songs.find((row) => row.id === songId);
    expect(song.artistIds).toEqual(["existing-nmixx"]);
    expect(song.coverImage).toContain("spotifycdn.com");
    expect(first.albums.find((row) => row.id === song.albumId)?.artistIds).toEqual(song.artistIds);
    expect(first.musicVideos.find((row) => row.id === song.musicVideoId)?.songId).toBe(songId);
    expect(first.songs.filter((row) => row.title.toLowerCase() === "blue valentine")).toHaveLength(1);
  } finally {
    await database.delete();
  }
});
