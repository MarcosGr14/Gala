import { describe, it, expect } from "vitest";
import { fixture } from "./fixtures.js";
import {
  createIndex,
  resolveFromIndex,
} from "../src/services/entityService.js";
import {
  entityStatistics,
  wasMemberDuringSeason,
  rankEntities,
} from "../src/services/statistics.js";
import { buildStats } from "../src/services/statsService.js";
import { ENTITY_TABLES } from "../src/data/catalog.js";
describe("Historical memberships", () => {
  it.each([
    [2023, false],
    [2024, true],
    [2026, true],
    [2029, false],
  ])("tests membership in %i", (year, expected) =>
    expect(wasMemberDuringSeason(fixture().memberships[0], year)).toBe(
      expected,
    ),
  );
  it("does not infer former membership without an end date", () =>
    expect(wasMemberDuringSeason({ status: "former" }, 2024)).toBe(false));
  it("supports undated current legacy membership", () =>
    expect(wasMemberDuringSeason({ status: "currentMember" }, 2024)).toBe(
      true,
    ));
  it("rejects unknown season", () =>
    expect(wasMemberDuringSeason({ status: "current" }, undefined)).toBe(
      false,
    ));
});
describe("Award result accounting", () => {
  it("counts credited works once per performer without transferring cover or outfit credits", () => {
    const data = fixture();
    data.songs = [{ id: "track", artistIds: ["x"], musicVideoId: "video" }];
    data.musicVideos = [{ id: "video" }];
    data.performances = [
      { id: "dance", artistIds: ["x"], groupIds: ["x"], songIds: ["track"] },
      { id: "live", artistIds: ["x"], songIds: ["track"] },
      { id: "cover", artistIds: ["a"], songIds: ["track"] },
    ];
    data.outfits = [{ id: "look", idolId: "b", songId: "track" }];
    data.documentaries = [{ id: "film", groupIds: ["y"] }];
    data.awardResults = [
      ["song", "track"], ["performance", "dance"], ["performance", "live"],
      ["musicVideo", "video"], ["performance", "cover"], ["outfit", "look"],
      ["documentary", "film"],
    ].map(([winnerType, id]) => ({
      id, winnerType, winnerIds: [id], categoryId: "d", seasonId: "s26",
    }));
    const rows = buildStats(data);
    const group = rows.find(row => row.id === "x");
    expect(group.direct.map(row => row.id).sort()).toEqual(["dance", "live", "track", "video"]);
    expect(group).toMatchObject({ directEntityWins: 0, totalLegacyAwards: 4, bestSeasonWins: 4, legacyDaesangs: 4 });
    for (const id of ["a", "b", "y"]) {
      expect(rows.find(row => row.id === id).directWins).toBe(1);
    }
  });
  it("shows a linked documentary win in both title profiles", () => {
    const data = fixture();
    data.dramas = [{ id: "show", format: "variety" }];
    data.documentaries = [{ id: "doc", dramaId: "show" }];
    data.awardResults.push({
      id: "nonfiction", seasonId: "s26", categoryId: "c",
      winnerType: "documentary", winnerIds: ["doc"],
    });
    const index = createIndex(data);
    expect(entityStatistics("drama", "show", data, index).directWins).toBe(1);
    expect(entityStatistics("documentary", "doc", data, index).directWins).toBe(1);
  });
  it("credits subunit results and works once to the parent and keeps the original winners", () => {
    const data = fixture();
    data.groups.push(
      { id: "unit1", type: "subunit", parentGroupId: "x" },
      { id: "unit2", type: "subunit", parentGroupId: "unit1" },
    );
    data.songs = [{ id: "track", artistIds: ["unit2"] }];
    data.musicVideos = [{ id: "video", songId: "track" }];
    data.awardResults[1].winnerIds.push("unit1");
    const shared = {
      id: "shared", seasonId: "s26", categoryId: "d",
      winners: [{ id: "unit1", type: "group" }, { id: "unit2", type: "group" }],
    };
    data.awardResults.push(shared,
      { id: "mv", seasonId: "s26", categoryId: "c", winnerType: "musicVideo", winnerIds: ["video"] },
    );
    const index = createIndex(data);
    const parent = entityStatistics("group", "x", data, index);
    expect(parent).toMatchObject({ directWins: 3, directEntityWins: 1, directDaesangs: 2, totalLegacyAwards: 4 });
    expect(parent.subunitAwards.map((row) => row.id)).toEqual(["shared", "mv"]);
    expect(entityStatistics("group", "unit2", data, index).directWins).toBe(2);
    expect(entityStatistics("group", "y", data, index).directWins).toBe(0);
    expect(shared.winners.map((winner) => winner.id)).toEqual(["unit1", "unit2"]);
  });
  it("deduplicates a same-group duo and excludes the former member in 2029", () => {
    const data = fixture(),
      s = entityStatistics("group", "x", data, createIndex(data));
    expect(s).toMatchObject({
      directWins: 1,
      associatedMemberWins: 1,
      totalLegacyAwards: 2,
      directDaesangs: 1,
      associatedDaesangs: 0,
      legacyDaesangs: 1,
      seasonsWon: 1,
      bestSeason: 2024,
    });
    expect(
      entityStatistics("idol", "a", data, createIndex(data)).directWins,
    ).toBe(2);
    expect(
      entityStatistics("idol", "b", data, createIndex(data)).directWins,
    ).toBe(1);
    expect(data.awardResults).toHaveLength(3);
  });
  it("credits two different groups once each for a shared duo", () => {
    const data = fixture();
    data.memberships[1].groupId = "y";
    const index = createIndex(data);
    expect(
      entityStatistics("group", "x", data, index).associatedMemberWins,
    ).toBe(1);
    expect(
      entityStatistics("group", "y", data, index).associatedMemberWins,
    ).toBe(1);
  });
  it("deduplicates repeated membership periods and duplicate result reads", () => {
    const data = fixture();
    data.memberships.push({ ...data.memberships[0], id: "m3" });
    data.awardResults.push({ ...data.awardResults[0] });
    expect(
      entityStatistics("group", "x", data, createIndex(data)).totalLegacyAwards,
    ).toBe(2);
  });
  it("separates associated Daesangs and deduplicates a mixed group/member win", () => {
    const data = fixture();
    data.categories[0].tier = "daesang";
    data.awardResults[1].winners = [
      { id: "x", type: "group" },
      { id: "b", type: "idol" },
    ];
    data.awardResults[1].winnerIds = ["x", "b"];
    const s = entityStatistics("group", "x", data, createIndex(data));
    expect(s).toMatchObject({
      directDaesangs: 1,
      associatedDaesangs: 1,
      legacyDaesangs: 2,
      totalLegacyAwards: 2,
    });
  });
  it("uses typed winners when IDs collide across tables", () => {
    const data = fixture();
    data.groups.push({ id: "a", name: "Another artist" });
    expect(
      entityStatistics("group", "a", data, createIndex(data)).directWins,
    ).toBe(0);
  });
  it("matches nominations by slot and avoids win rates over 100%", () => {
    const data = fixture();
    data.nominations = [
      {
        id: "n",
        seasonId: "s24",
        categoryId: "c",
        entityId: "a",
        entityType: "idol",
      },
      {
        id: "n2",
        seasonId: "s24",
        categoryId: "c",
        entityId: "a",
        entityType: "idol",
      },
    ];
    expect(
      entityStatistics("idol", "a", data, createIndex(data)),
    ).toMatchObject({ nominations: 1, winRate: 100 });
    data.nominations[0].slot = "male";
    data.nominations[1].slot = "male";
    expect(entityStatistics("idol", "a", data, createIndex(data)).winRate).toBe(
      0,
    );
  });
  it("returns unknown win rate without nominations", () => {
    const data = fixture();
    expect(
      entityStatistics("idol", "a", data, createIndex(data)).winRate,
    ).toBeNull();
  });
  it("ranks ties equally and does not change persistent data", () => {
    const data = fixture(),
      before = JSON.stringify(data);
    buildStats(data);
    expect(
      rankEntities(
        [
          { name: "B", n: 3 },
          { name: "A", n: 3 },
          { name: "C", n: 1 },
        ],
        "n",
      ).map((r) => [r.name, r.rank]),
    ).toEqual([
      ["A", 1],
      ["B", 1],
      ["C", 3],
    ]);
    expect(JSON.stringify(data)).toBe(before);
  });
});
describe("Generic entity resolver", () => {
  it.each(Object.entries(ENTITY_TABLES))("resolves %s", (type, table) => {
    const data = fixture();
    data[table] = [
      {
        id: "target",
        title: "Title",
        name: "Name",
        stageName: type === "idol" ? "Stage" : undefined,
        photo: "https://example.com/photo.jpg",
        artistIds: ["a"],
      },
    ];
    const result = resolveFromIndex(type, "target", createIndex(data));
    expect(result).toMatchObject({
      id: "target",
      entityType: type,
      image: "https://example.com/photo.jpg",
    });
    expect(result.name).toBe(type === "idol" ? "Stage" : "Name");
  });
  it("keeps missing references visible as unavailable", () =>
    expect(
      resolveFromIndex("song", "missing", createIndex(fixture())).missing,
    ).toBe(true));
});
