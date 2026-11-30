import { winnerRefs } from "./entityService.js";
import { ENTITY_TABLES } from "../data/catalog.js";

export function wasMemberDuringSeason(membership, season) {
  const year = Number(typeof season === "object" ? season?.year : season);
  if (!Number.isInteger(year)) return false;
  // Without an end date, a former membership cannot establish historical eligibility.
  if (
    ["former", "formerMember"].includes(membership.status) &&
    !membership.endDate
  )
    return false;
  const start = membership.startDate
    ? Number(membership.startDate.slice(0, 4))
    : -Infinity;
  const end = membership.endDate
    ? Number(membership.endDate.slice(0, 4))
    : Infinity;
  return start <= year && end >= year;
}
const unique = (rows) => [
  ...new Map(rows.map((row) => [row.id, row])).values(),
];

function creditsSubunit(ref, subunitIds, index) {
  if (ref.type === "group") return subunitIds.has(ref.id);
  if (!["song", "album", "musicVideo", "performance", "outfit", "documentary"].includes(ref.type)) return false;
  const media = index[ENTITY_TABLES[ref.type]]?.get(ref.id);
  if (!media) return false;
  const song = index.songs?.get(media.songId);
  return [media.groupId, ...(media.groupIds || []), ...(media.artistIds || []),
    ...(song?.groupIds || []), ...(song?.artistIds || [])].some((id) => subunitIds.has(id));
}

export function entityStatistics(type, id, data, index) {
  const awards = unique(data.awardResults);
  const linkedDocumentaries = new Set(type === "drama"
    ? (data.documentaries || []).filter((row) => row.dramaId === id).map((row) => row.id)
    : []);
  const linkedDramaId = type === "documentary" ? index.documentaries?.get(id)?.dramaId : null;
  const directEntity = awards.filter((a) =>
    winnerRefs(a).some((r) =>
      (r.id === id && r.type === type) ||
      (r.type === "documentary" && linkedDocumentaries.has(r.id)) ||
      (r.type === "drama" && linkedDramaId && r.id === linkedDramaId),
    ),
  );
  const mediaAwards = ["idol", "group"].includes(type)
    ? awards.filter((award) =>
        winnerRefs(award).some((ref) => {
          if (!["song", "album"].includes(ref.type)) return false;
          const media = index[ref.type === "song" ? "songs" : "albums"]?.get(ref.id);
          return (
            media &&
            [...(media.artistIds || []), ...(media.groupIds || [])].includes(id)
          );
        }),
      )
    : [];
  const subunitIds = new Set();
  if (type === "group") {
    for (const group of index.groups.values()) {
      const visited = new Set([group.id]);
      for (let unit = group; unit?.type === "subunit" && unit.parentGroupId;) {
        if (visited.has(unit.parentGroupId)) break;
        if (unit.parentGroupId === id) {
          subunitIds.add(group.id);
          break;
        }
        visited.add(unit.parentGroupId);
        unit = index.groups.get(unit.parentGroupId);
      }
    }
  }
  const ownIdsToCredit = type === "group" && index.groups.get(id)?.type === "subunit"
    ? new Set([id])
    : null;
  const unitMediaAwards = ownIdsToCredit
    ? awards.filter((award) => winnerRefs(award).some((ref) => creditsSubunit(ref, ownIdsToCredit, index)))
    : [];
  const ownAwards = unique([...directEntity, ...mediaAwards, ...unitMediaAwards]);
  const ownIds = new Set(ownAwards.map((award) => award.id));
  const subunitAwards = subunitIds.size
    ? awards.filter((award) => !ownIds.has(award.id) &&
        winnerRefs(award).some((ref) => creditsSubunit(ref, subunitIds, index)))
    : [];
  const direct = [...ownAwards, ...subunitAwards];
  const directIds = new Set(direct.map((a) => a.id));
  const memberships =
    type === "group" ? data.memberships.filter((m) => m.groupId === id) : [];
  const associated = awards.filter(
    (a) =>
      !directIds.has(a.id) &&
      memberships.some(
        (m) =>
          wasMemberDuringSeason(m, index.seasons.get(a.seasonId)) &&
          winnerRefs(a).some((r) => r.type === "idol" && r.id === m.idolId),
      ),
  );
  const legacy = unique([...direct, ...associated]);
  const daesangs = (rows) =>
    rows.filter((a) => index.categories.get(a.categoryId)?.tier === "daesang")
      .length;
  const counts = new Map();
  for (const award of legacy)
    counts.set(award.seasonId, (counts.get(award.seasonId) || 0) + 1);
  const best = [...counts].sort(
    (a, b) =>
      b[1] - a[1] ||
      (index.seasons.get(b[0])?.year || 0) -
        (index.seasons.get(a[0])?.year || 0),
  )[0];
  const nominationMap = new Map();
  for (const nomination of data.nominations || []) {
    if (nomination.entityId !== id || (nomination.entityType && nomination.entityType !== type)) continue;
    const key = `${nomination.seasonId}:${nomination.categoryId}:${nomination.slot || ""}`;
    nominationMap.set(key, nomination);
  }
  const nominations = [...nominationMap.values()];
  const matchedNominations = nominations.filter((nomination) =>
    awards.some((award) =>
      award.seasonId === nomination.seasonId &&
      award.categoryId === nomination.categoryId &&
      (award.slot || "") === (nomination.slot || "") &&
      winnerRefs(award).some((winner) => winner.id === id && winner.type === type),
    ),
  ).length;
  return {
    direct,
    subunitAwards,
    associated,
    legacy,
    directWins: direct.length,
    directEntityWins: directEntity.length,
    associatedMemberWins: associated.length,
    totalLegacyAwards: legacy.length,
    directDaesangs: daesangs(direct),
    associatedDaesangs: daesangs(associated),
    legacyDaesangs: daesangs(legacy),
    nominations: nominations.length,
    winRate: nominations.length
      ? Math.round((matchedNominations / nominations.length) * 100)
      : null,
    seasonsWon: counts.size,
    bestSeason: best ? index.seasons.get(best[0])?.year : null,
    bestSeasonWins: best?.[1] || 0,
    categoriesWon: new Set(legacy.map((a) => a.categoryId)).size,
  };
}
export function rankEntities(rows, metric) {
  return rows
    .filter((row) => row[metric] > 0)
    .sort((a, b) => b[metric] - a[metric] || a.name.localeCompare(b.name))
    .map((row, i, sorted) => ({
      ...row,
      count: row[metric],
      rank: sorted.findIndex((r) => r[metric] === row[metric]) + 1,
    }));
}
