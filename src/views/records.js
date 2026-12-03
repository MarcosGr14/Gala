import { page, heading, photo, entityHref, empty } from "../components/ui.js";
import { buildStats } from "../services/statsService.js";
import { rankEntities } from "../services/statistics.js";
import { loadNearbyArchivePhotos } from "../components/archivePhotos.js";
import { escapeHtml as e } from "../utils/helpers.js";
const metrics = {
  directWins: "Wins incl. songs & albums",
  directDaesangs: "Daesangs incl. songs & albums",
  totalLegacyAwards: "Group wins incl. members & subunits",
  allWins: "All wins · incl. members & subunits",
  associatedMemberWins: "Associated member wins",
  associatedDaesangs: "Associated Daesangs",
  legacyDaesangs: "Legacy Daesangs",
  bestSeasonWins: "Best season",
  categoriesWon: "Categories won",
};
const featuredMetrics = [
  ["allWins", "Wins"], ["directDaesangs", "Daesangs"], ["bestSeasonWins", "Best season"],
];

export function renderRecords(data) {
  const v2 = document.documentElement.dataset.glVersion === "v2";
  const stats = buildStats(data);
  const root = page(
    heading(
      "THE ALL-TIME HONOR ROLL",
      "Records that endure.",
      "Explore direct wins, the legacy of a group, and the highest honors.",
    ) +
      (v2 ? '<div class="gl-record-metrics" role="group" aria-label="Featured records">' +
        featuredMetrics.map(([key, label]) => '<button type="button" class="badge" data-record-metric="' + key + '">' + label + '</button>').join("") + '</div>' : "") +
      `<div class="toolbar"><label>Season<select data-season><option value="">All seasons · all-time</option>${[...data.seasons].sort((a,b) => b.year-a.year).map(s => '<option value="' + e(s.id) + '">' + e(s.year) + '</option>').join("")}</select></label><label class="search-label">Search records<input type="search" data-search placeholder="Find an artist or group…"></label><label>Record<select data-metric>${Object.entries(
        metrics,
      )
        .map(
          ([key, label]) =>
            '<option value="' + key + '"' + (key === "allWins" ? " selected" : "") + '>' + label + "</option>",
        )
        .join(
          "",
        )}</select></label><label>Artists<select data-type><option value="">All artists</option><option value="idol">Idols</option><option value="group">Groups</option></select></label><label>Order<select data-order><option value="rank">Most wins</option><option value="name">Name A–Z</option><option value="gender">Gender</option></select></label></div><p class="small" data-explainer></p><div class="leaderboard" data-rankings></div>`,
    v2 ? "gl-records" : "",
  );
  const metricSelect = root.querySelector("[data-metric]");
  const rankings = root.querySelector("[data-rankings]");
  let stopPhotos;
  const render = () => {
    const metric = metricSelect.value,
      type = root.querySelector("[data-type]").value,
      query = root.querySelector("[data-search]").value.trim().toLocaleLowerCase(),
      order = root.querySelector("[data-order]").value,
      seasonId = root.querySelector("[data-season]").value;
    const groupOnly = [
      "totalLegacyAwards",
      "associatedMemberWins",
      "associatedDaesangs",
      "legacyDaesangs",
    ].includes(metric);
    const rows = rankEntities(
      stats.map((row) => {
        if (!seasonId) return row;
        const awards = (row.entityType === "group" ? row.legacy : row.direct)
          .filter((award) => award.seasonId === seasonId);
        const associated = row.entityType === "group"
          ? row.associated.filter((award) => award.seasonId === seasonId)
          : [];
        const direct = row.direct.filter((award) => award.seasonId === seasonId);
        const daesangs = (items) => items.filter((award) => data.categories.find((category) => category.id === award.categoryId)?.tier === "daesang").length;
        const seasonalMetric = {
          directWins: direct.length,
          directDaesangs: daesangs(direct),
          totalLegacyAwards: awards.length,
          allWins: awards.length,
          associatedMemberWins: associated.length,
          associatedDaesangs: daesangs(associated),
          legacyDaesangs: daesangs(awards),
          bestSeasonWins: awards.length,
          categoriesWon: new Set(awards.map((award) => award.categoryId)).size,
        }[metric];
        return { ...row, [metric]: seasonalMetric, bestSeason: data.seasons.find((season) => season.id === seasonId)?.year };
      }).map((row) => seasonId ? row : ({
        ...row,
        allWins: row.entityType === "group" ? row.totalLegacyAwards : row.directWins,
      })).filter(
        (r) =>
          (!type || r.entityType === type) &&
          (!groupOnly || r.entityType === "group") &&
          `${r.name} ${r.subtitle} ${r.gender || ""} ${r.type || ""}`.toLocaleLowerCase().includes(query),
      ),
      metric,
    );
    if (order === "name") rows.sort((a, b) => a.name.localeCompare(b.name));
    if (order === "gender") rows.sort((a, b) => String(a.gender || a.type || "other").localeCompare(String(b.gender || b.type || "other")) || a.name.localeCompare(b.name));
    const seasonLabel = seasonId ? ` in ${data.seasons.find((season) => season.id === seasonId)?.year}` : " across all seasons";
    root.querySelector("[data-explainer]").textContent = groupOnly
      ? `Group records${seasonLabel} include eligible member awards and subunit wins, counted once per result. Ties share a rank.`
      : `Artist records${seasonLabel} include awards won directly and through their songs or albums. Group totals also include subunit wins. Shared results count once for each winning artist. Ties share a rank.`;
    const featuredLabel = v2 ? featuredMetrics.find(([key]) => key === metric)?.[1] : null;
    const ties = new Map();
    let max = 1;
    if (v2) {
      for (const row of rows) {
        ties.set(row.rank, (ties.get(row.rank) || 0) + 1);
        max = Math.max(max, row.count);
      }
      for (const button of root.querySelectorAll("[data-record-metric]")) {
        button.setAttribute("aria-pressed", String(button.dataset.recordMetric === metric));
      }
    }
    stopPhotos?.();
    rankings.innerHTML = rows.length
      ? rows
          .map(
            (row, position) => {
              const rank = v2 ? row.rank : String(row.rank).padStart(2, "0");
              const tie = v2 && ties.get(row.rank) > 1 ? '<span class="gl-rank-tie">Tie</span>' : "";
              const bar = v2 ? '<span class="gl-rank-bar" aria-hidden="true" style="--gl-rank-share:' + (row.count / max * 100) + '%"></span>' : "";
              return `<a href="${entityHref(row)}" class="rank-row ${row.rank === 1 ? "rank-first" : ""}"><span class="rank-number">${rank}</span>${photo(row, "", v2 ? { defer: position >= 6 } : {})}<div class="rank-name"><span class="eyebrow">${e(row.entityType)}${tie}</span><h3>${e(row.name)}</h3>${bar}</div><div class="rank-value"><strong>${row.count}</strong><span>${metric === "bestSeasonWins" && !seasonId ? e(row.bestSeason) : e(featuredLabel || metrics[metric])}</span></div><span class="rank-arrow" aria-hidden="true">↗</span></a>`;
            },
          )
          .join("")
      : empty(
          "No records in this collection.",
          "Records appear as winners are added.",
        );
    if (v2) stopPhotos = loadNearbyArchivePhotos(rankings);
  };
  for (const button of root.querySelectorAll("[data-record-metric]")) {
    button.onclick = () => {
      if (metricSelect.value === button.dataset.recordMetric) return;
      metricSelect.value = button.dataset.recordMetric;
      render();
    };
  }
  root.cleanup = () => stopPhotos?.();
  root.querySelectorAll("select").forEach((el) => (el.onchange = render));
  root.querySelector("[data-search]").oninput = render;
  render();
  return root;
}
