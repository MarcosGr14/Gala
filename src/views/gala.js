import { page, heading, awardCard, empty, metric } from "../components/ui.js";
import { createIndex, populateAward, resolveFromIndex } from "../services/entityService.js";
import { escapeHtml as e, safeUrl } from "../utils/helpers.js";
import { loadNearbyArchivePhotos } from "../components/archivePhotos.js";
import { startPresentation } from "./presentation.js";
const galaAwardCard = (award, options = {}) => awardCard(award, { imageFit: "contain", backdrop: true, winnerDetails: true, ...options });
function galaMetrics(awards, daesangs) {
  return metric(awards.length, "Awards distributed") + metric(daesangs.length, "Daesangs") +
    metric(new Set(awards.flatMap((award) => award.winners.map((winner) => winner.entityType + ":" + winner.id))).size, "Winners") +
    metric(new Set(awards.map((award) => award.categoryId)).size, "Categories");
}

function renderGalaV2(seasons, season, awards, regular, daesangs, families, data, index) {
  const byResultSlot = new Map();
  for (const row of data.nominations || []) {
    if (row.seasonId !== season.id) continue;
    const category = index.categories.get(row.categoryId);
    const type = row.entityType || (category?.winnerType === "pair" ? "idol" : category?.winnerType);
    const nominee = resolveFromIndex(type, row.entityId, index);
    if (nominee.missing) continue;
    const key = JSON.stringify([row.categoryId, row.slot || ""]);
    if (!byResultSlot.has(key)) byResultSlot.set(key, new Set());
    byResultSlot.get(key).add(nominee.name);
  }
  const v2Card = (award, priorityImage = false) => galaAwardCard(award, {
    deferImages: true, priorityImage,
    nominees: [...(byResultSlot.get(JSON.stringify([award.categoryId, award.slot || ""])) || [])],
  });
  const returnToSeason = document.activeElement?.closest(".gl-season-tabs");
  const featured = daesangs.find((award) => award.category.id === "cat_album_of_the_year") || daesangs[0];
  const orderedDaesangs = featured ? [featured, ...daesangs.filter((award) => award !== featured)] : [];
  const byFamily = families.map((family) => [family, regular.filter((award) => award.category.family === family)]);
  const seasonLinks = seasons.map((item) => `<a href="#gala/${encodeURIComponent(item.id)}"${item.id === season.id ? ' aria-current="page"' : ""} aria-label="${e(item.title)}">${e(item.year)}</a>`).join("");
  const root = page(`
    <header class="gl-season-header">
      ${safeUrl(season.image) ? '<img class="season-background" alt="" aria-hidden="true" data-gl-src="' + e(safeUrl(season.image)) + '">' : ""}
      <p class="eyebrow">The annual celebration · Edition ${e(season.year - 2023)}</p>
      <h1>GALA <em>${e(season.year)}</em></h1>
      <p class="lede">${e(season.description || "A celebration of the unforgettable.")}</p>
      <div class="gl-season-toolbar">
        <nav class="gl-season-tabs" aria-label="Gala seasons">${seasonLinks}</nav>
        <button type="button" class="button" data-present ${awards.length ? "" : "disabled"}>Presentation mode <span aria-hidden="true">▷</span></button>
      </div>
    </header>
    <div class="metrics">${galaMetrics(awards, daesangs)}</div>
    <section class="gl-gala-honors" aria-labelledby="gl-daesang-title">
      <div class="section-heading"><h2 id="gl-daesang-title">Daesangs.</h2><span class="gold-star" aria-hidden="true">✦</span></div>
      ${orderedDaesangs.length ? '<div class="gl-daesang-grid">' + orderedDaesangs.map((award, index) => v2Card(award, index === 0)).join("") + "</div>" : empty("The highest honors are still to come.", "Daesang results for this season will appear here.")}
    </section>
    <section class="gl-gala-regular" aria-labelledby="gl-regular-title">
      <div class="section-heading"><h2 id="gl-regular-title">Regular awards.</h2></div>
      ${byFamily.length ? `
        <div class="gl-family-filters" role="group" aria-label="Filter regular awards">
          <button type="button" class="badge" data-family-filter="all" aria-pressed="true">All</button>
          ${byFamily.map(([family], index) => `<button type="button" class="badge" data-family-filter="${index}" aria-pressed="false">${e(family)}</button>`).join("")}
        </div>
        <p class="visually-hidden" role="status" data-family-summary>${regular.length} awards</p>
        ${byFamily.map(([family, results], index) => `<section class="gl-award-family" data-family-panel="${index}" aria-labelledby="gl-gala-family-${index}">
          <h3 id="gl-gala-family-${index}" class="family-heading">${e(family)}</h3><div class="card-grid">${results.map((award) => v2Card(award)).join("")}</div>
        </section>`).join("")}`
        : empty("No regular awards yet.", "Register a winner to begin the collection.")}
    </section>`, "gala-page gl-gala-v2");
  root.cleanup = loadNearbyArchivePhotos(root);
  root.querySelector("[data-present]").onclick = () => startPresentation([...regular, ...daesangs]);
  const filters = root.querySelector(".gl-family-filters");
  const panels = [...root.querySelectorAll("[data-family-panel]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  filters?.addEventListener("click", (event) => {
    const selected = event.target.closest("[data-family-filter]");
    if (!selected) return;
    const key = selected.dataset.familyFilter;
    if (selected.getAttribute("aria-pressed") === "true") return;
    const movingPanel = reduced.matches ? null : panels.find((panel) =>
      !panel.hidden && (key === "all" || panel.dataset.familyPanel === key),
    );
    const previousTop = movingPanel?.getBoundingClientRect().top;
    for (const button of filters.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button === selected));
    }
    for (const panel of panels) {
      panel.hidden = key !== "all" && panel.dataset.familyPanel !== key;
    }
    if (movingPanel) {
      const shift = previousTop - movingPanel.getBoundingClientRect().top;
      if (Math.abs(shift) > 1) {
        const offset = Math.max(-24, Math.min(24, shift));
        movingPanel.getAnimations().forEach((animation) => animation.cancel());
        movingPanel.animate([{ transform: `translateY(${offset}px)` }, { transform: "none" }], {
          duration: 180, easing: "ease-out",
        });
      }
    }
    const total = key === "all" ? regular.length : byFamily[Number(key)][1].length;
    root.querySelector("[data-family-summary]").textContent = `${total} ${total === 1 ? "award" : "awards"}`;
  });
  if (returnToSeason) root.restoreState = () => {
    window.scrollTo(0, 0);
    root.querySelector(".gl-season-tabs [aria-current]")?.focus({ preventScroll: true });
  };
  return root;
}

export function renderGala(data, seasonId) {
  const index = createIndex(data),
    seasons = [...data.seasons].sort((a, b) => b.year - a.year);
  const season = seasons.find((s) => s.id === seasonId) || seasons[0];
  if (!season)
    return page(
      heading("THE ANNUAL CELEBRATION", "Gala.") +
        empty("Create your first season."),
    );
  const awards = data.awardResults
    .filter((a) => a.seasonId === season.id)
    .map((a) => populateAward(a, index))
    .sort((a, b) => (a.category.sortOrder || 0) - (b.category.sortOrder || 0));
  const daesangs = awards.filter((a) => a.tier === "daesang"),
    regular = awards.filter((a) => a.tier !== "daesang");
  const families = [...new Set(regular.map((a) => a.category.family))];
  if (document.documentElement.dataset.glVersion === "v2")
    return renderGalaV2(seasons, season, awards, regular, daesangs, families, data, index);
  const root = page(
    heading("THE ANNUAL CELEBRATION", "Every year. A new legacy.") +
      `<div class="toolbar"><label>Season<select id="season-select">${seasons.map((s) => '<option value="' + e(s.id) + '" ' + (s.id === season.id ? "selected" : "") + ">" + s.year + " · " + e(s.title) + "</option>").join("")}</select></label><button class="button secondary" data-present ${awards.length ? "" : "disabled"}>▶ Present this Gala</button></div>
 <div class="season-banner">${safeUrl(season.image) ? '<img class="season-background" alt="" src="' + e(safeUrl(season.image)) + '">' : ""}<div><p class="eyebrow">EDITION ${season.year - 2023}</p><h2>${e(season.title)}</h2><p>${e(season.description || "A celebration of the unforgettable.")}</p></div><span class="season-year">${season.year}</span></div>
 <div class="metrics">${galaMetrics(awards, daesangs)}</div>
 <div class="section-heading"><div><p class="eyebrow">THE HIGHEST HONOR</p><h2>Daesangs.</h2></div><span class="gold-star">✦</span></div>${daesangs.length ? '<div class="card-grid">' + daesangs.map((award) => galaAwardCard(award)).join("") + "</div>" : empty("The highest honors are still to come.", "Daesang results for this season will appear here.")}
 <div class="section-heading"><div><p class="eyebrow">EXCELLENCE IN EVERY FORM</p><h2>Regular awards.</h2></div></div>${
   regular.length
     ? families
         .map(
           (f) =>
             '<h3 class="family-heading">' +
             e(f) +
             '</h3><div class="card-grid">' +
             regular
               .filter((a) => a.category.family === f)
               .map((award) => galaAwardCard(award))
               .join("") +
             "</div>",
         )
         .join("")
     : empty(
         "No regular awards yet.",
         "Register a winner to begin the collection.",
       )
 }`,
    "gala-page",
  );
  root.querySelector("#season-select").onchange = (event) => {
    location.hash = "gala/" + encodeURIComponent(event.target.value);
  };
  root.querySelector("[data-present]").onclick = () =>
    startPresentation([...regular, ...daesangs]);
  return root;
}
