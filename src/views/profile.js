import {
  page,
  heading,
  photo,
  entityCard,
  entityHref,
  awardCard,
  modal,
  metric,
  empty,
} from "../components/ui.js";
import {
  createIndex,
  resolveFromIndex,
  populateAward,
  winnerRefs,
  loadSnapshot,
} from "../services/entityService.js";
import { entityStatistics } from "../services/statistics.js";
import { ENTITY_TABLES } from "../data/catalog.js";
import { FORMS } from "../data/fields.js";
import { escapeHtml as e, safeUrl } from "../utils/helpers.js";
export function renderProfile(type, id, data, canEdit = true) {
  const v2 = document.documentElement.dataset.glVersion === "v2";
  const index = createIndex(data),
    entity = resolveFromIndex(type, id, index);
  if (entity.missing)
    return page(
      heading("ARCHIVE", "Entry not found.") +
        empty(
          "This entry is unavailable.",
          "The link may be outdated. Browse the archive to find it.",
        ),
    );
  const stats = entityStatistics(type, id, data, index);
  const workWins = stats.directWins - stats.directEntityWins - stats.subunitAwards.length;
  const parentGroup = type === "group" ? index.groups.get(entity.parentGroupId) : null;
  const subunits = type === "group"
    ? data.groups.filter((group) => group.parentGroupId === id && group.type === "subunit")
    : [];
  const memberships = data.memberships.filter((m) =>
    type === "group" ? m.groupId === id : m.idolId === id,
  );
  const relatedArtists = memberships.map((membership) => {
    const related = resolveFromIndex(
      type === "group" ? "idol" : "group",
      type === "group" ? membership.idolId : membership.groupId,
      index,
    );
    return { ...related, gender: related.gender || related.type, birthDate: related.birthDate, subtitle: [membership.role, membership.status].filter(Boolean).join(" · "), membership };
  });
  const sections = Object.entries(ENTITY_TABLES)
    .filter(([t]) => !["idol", "group", "agency"].includes(t))
    .map(([t, table]) => {
      const rows = data[table].filter(
        (r) =>
          r.id !== id &&
          ((t === "album" && r.id === entity.albumId) ||
            (t === "drama" && r.id === entity.dramaId) ||
            (t === "documentary" && r.dramaId === id) ||
            (r.artistIds || []).includes(id) ||
            (r.groupIds || []).includes(id) ||
            (r.actorIds || []).includes(id) ||
            (r.directorIds || []).includes(id) ||
            (r.writerIds || []).includes(id) ||
            (r.agencyIds || []).includes(id) ||
            r.idolId === id ||
            r.groupId === id ||
            r.albumId === id ||
            r.songId === id ||
            r.musicVideoId === id ||
            (r.songIds || []).includes(id)),
      );
      return rows.length
        ? '<div class="section-heading"><h2>' +
            e(
              {
                musicVideo: "Music videos",
                song: "Songs",
                album: "Albums",
                performance: "Performances",
                outfit: "Outfits",
                documentary: "Documentaries",
                drama: "Dramas and series",
              }[t],
            ) +
            '</h2></div><div class="entity-grid">' +
            rows
              .map((r) => entityCard(resolveFromIndex(t, r.id, index)))
              .join("") +
            "</div>"
        : "";
    })
    .join("");
  const history = (rows) =>
    rows.length
      ? '<div class="card-grid">' +
        rows
          .map((a) => populateAward(a, index))
          .sort((a, b) => b.year - a.year)
          .map(awardCard)
          .join("") +
        "</div>"
      : empty("No awards yet.", "The next chapter is still being written.");
  const collaborators = [
    ...new Map(
      stats.direct
        .filter((award) => !stats.subunitAwards.includes(award))
        .filter((award) => winnerRefs(award).some(w => w.id === id && w.type === type))
        .flatMap((a) => populateAward(a, index).winners)
        .filter((w) => w.id !== id || w.entityType !== type)
        .filter((w) => w.entityType !== "group" || !subunits.some((unit) => unit.id === w.id))
        .map((w) => [w.entityType + ":" + w.id, w]),
    ).values(),
  ];
  const dramaFacts = type === "drama"
    ? [entity.format, data.documentaries.some((row) => row.dramaId === id && !row.archivedAt && row.active !== false) ? "documentary" : "", entity.status, entity.network, entity.genre, entity.seasons ? `${entity.seasons} seasons` : "", entity.episodes ? `${entity.episodes} episodes` : ""].filter(Boolean)
    : [];
  const back = type === "group" ? "groups" : type === "idol" ? (["actor", "actress"].includes(entity.personType) ? "actors" : "artists") : ["drama", "documentary"].includes(type) ? "dramas" : "admin";
  const profileLinks = [
    { label: "Play on Spotify", url: entity.spotifyUrl },
    { label: "Website", url: entity.website },
    { label: type === "drama" ? "Watch trailer" : type === "song" ? "Official audio" : "Watch video", url: entity.videoUrl },
    { label: "Watch music video", url: index.musicVideos.get(entity.musicVideoId)?.videoUrl },
    ...(Array.isArray(entity.sourceLinks) ? entity.sourceLinks : []),
  ];
  const seenLinks = new Set();
  const links = profileLinks.map(({ label, url }) => {
    const href = safeUrl(url);
    if (!href || seenLinks.has(href)) return "";
    seenLinks.add(href);
    return `<a class="text-link" target="_blank" rel="noopener noreferrer" href="${e(href)}">${e(label)} ↗</a>`;
  }).join("");
  const awardsBySeason = new Map();
  if (v2) {
    for (const award of stats.legacy) {
      const season = index.seasons.get(award.seasonId);
      if (!season) continue;
      if (!awardsBySeason.has(season.id)) awardsBySeason.set(season.id, []);
      awardsBySeason.get(season.id).push(award);
    }
  }
  const timeline = [...awardsBySeason].sort(([a], [b]) => index.seasons.get(b).year - index.seasons.get(a).year);
  const timelineMarkup = timeline.length ? `
    <section class="gl-profile-timeline" aria-labelledby="gl-timeline-title">
      <div class="section-heading"><h2 id="gl-timeline-title">Awards by season.</h2></div>
      <ol>${timeline.map(([seasonId, rows]) => {
        const season = index.seasons.get(seasonId);
        return `<li><button type="button" data-profile-season="${e(seasonId)}"><span aria-hidden="true">✦</span><strong>${e(season.year)}</strong><small>${rows.length} ${rows.length === 1 ? "award" : "awards"}</small></button></li>`;
      }).join("")}</ol>
    </section>` : "";
  const portraitOptions = v2 ? { eager: true, priority: true, fit: type === "idol" ? entity.photoFit || "cover" : "contain" } : {};
  const root = page(`<a class="text-link" href="#${back}">← Back to the archive</a><header class="profile-header">${photo(entity, "", portraitOptions)}<div><p class="eyebrow">${e(entity.subtitle)} · ${e(entity.status || "ARCHIVE")}</p><h1>${e(entity.name)}</h1><button class="button secondary compact" data-edit-profile>Edit ${e(FORMS[type]?.label || type)}</button><p class="lede">${e(entity.description || entity.roles || "")}</p><p class="small">${entity.debutDate ? "DEBUT · " + e(entity.debutDate) : entity.releaseDate ? "RELEASED · " + e(entity.releaseDate) : ""}</p>${links ? `<div class="actions">${links}</div>` : ""}</div></header>
 <div class="metrics">${metric(type === "group" ? stats.totalLegacyAwards : stats.directWins, type === "group" ? "Legacy awards" : "Total awards")}${metric(stats.directEntityWins, "Direct wins")}${workWins ? metric(workWins, "From works") : ""}${metric(stats.directDaesangs, type === "group" ? "Daesangs incl. subunits" : "Daesangs incl. credited works")}${type === "group" ? (subunits.length ? metric(stats.subunitAwards.length, "From subunits") : "") + metric(stats.associatedMemberWins, "Associated wins") + metric(stats.associatedDaesangs, "Associated Daesangs") + metric(stats.legacyDaesangs, "Legacy Daesangs") : ""}${metric(stats.winRate === null ? "—" : stats.winRate + "%", "Win rate")}${metric(stats.seasonsWon, "Seasons won")}${metric(stats.bestSeason, "Best season")}</div>
 ${parentGroup ? '<p>Subunit of <a class="text-link" href="' + entityHref({ ...parentGroup, entityType: "group" }) + '">' + e(parentGroup.name) + ' ↗</a></p>' : ""}
 ${dramaFacts.length ? '<p class="small">' + dramaFacts.map(e).join(" · ") + '</p>' : ""}
 <p class="small">Win rate is matched nominations divided by distinct recorded nominations. Best season uses ${type === "group" ? "Legacy" : "direct"} awards; tied seasons show the most recent year.</p>
 ${timelineMarkup}
 <div class="section-heading"><h2>Award history.</h2></div>${history(stats.legacy)}
 ${stats.associated.length ? '<details class="panel"><summary>Member awards (' + stats.associated.length + ')</summary>' + history(stats.associated) + '</details>' : ""}
 ${stats.legacyDaesangs ? '<div class="section-heading"><h2>Daesang history.</h2></div>' + history(stats.legacy.filter((a) => index.categories.get(a.categoryId)?.tier === "daesang")) : ""}
 ${type === "drama" ? '<div class="section-heading"><h2>Cast.</h2></div><div class="entity-grid">' + (entity.actorIds || []).map((actorId) => entityCard(resolveFromIndex("idol", actorId, index))).join("") + '</div><div class="section-heading"><h2>Directors.</h2></div><div class="entity-grid">' + (entity.directorIds || []).map((personId) => entityCard(resolveFromIndex("idol", personId, index))).join("") + '</div><div class="section-heading"><h2>Writers.</h2></div><div class="entity-grid">' + (entity.writerIds || []).map((personId) => entityCard(resolveFromIndex("idol", personId, index))).join("") + '</div><div class="section-heading"><h2>Production companies.</h2></div><div class="entity-grid">' + (entity.agencyIds || []).map((agencyId) => entityCard(resolveFromIndex("agency", agencyId, index))).join("") + '</div>' : ""}
 ${type === "idol" && entity.agencyIds?.length ? '<div class="section-heading"><h2>Representation.</h2></div><div class="entity-grid">' + entity.agencyIds.map((agencyId) => entityCard(resolveFromIndex("agency", agencyId, index))).join("") + '</div>' : ""}
 ${relatedArtists.length ? '<div class="section-heading member-section-heading"><h2>' + (type === "group" ? "Members." : "Groups.") + '</h2>' + (type === "group" ? '<label>Order<select data-member-sort aria-label="Order group members"><option value="name">Name A–Z</option><option value="birth-oldest">Oldest first</option><option value="birth-youngest">Youngest first</option><option value="gender">Gender</option><option value="joined">Start date</option><option value="role">Role</option></select></label>' : "") + '</div><div class="entity-grid" data-related-grid></div><details class="panel"><summary>Membership timeline</summary>' + memberships.map((m) => "<p>" + e(resolveFromIndex(type === "group" ? "idol" : "group", type === "group" ? m.idolId : m.groupId, index).name) + " · " + e(m.startDate || "Start unknown") + " → " + e(m.endDate || (["former", "formerMember"].includes(m.status) ? "End unknown" : "Present")) + " · " + e(m.role || "Member") + "</p>").join("") + "</details>" : ""}
 ${subunits.length ? '<div class="section-heading"><h2>Subunits.</h2></div><div class="entity-grid">' + subunits.map((group) => entityCard(resolveFromIndex("group", group.id, index))).join("") + "</div>" : ""}
 ${sections}${collaborators.length ? '<div class="section-heading"><h2>Collaborations.</h2></div><div class="entity-grid">' + collaborators.map(entityCard).join("") + "</div>" : ""}`, v2 ? "gl-profile gl-profile-" + type : "");
  root.querySelector(".gl-profile-timeline")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-profile-season]");
    if (!button) return;
    const seasonId = button.dataset.profileSeason;
    const season = index.seasons.get(seasonId);
    const content = document.createElement("div");
    content.className = "gl-profile-season-results";
    content.innerHTML = history(awardsBySeason.get(seasonId));
    const dialog = modal(`${season.year} awards · ${entity.name}`, content);
    content.addEventListener("click", (event) => {
      if (event.target.closest("a")) dialog.close();
    });
  });
  const editProfile = root.querySelector("[data-edit-profile]");
  if (!canEdit) editProfile.remove();
  else editProfile.onclick = async () => {
    const record = data[ENTITY_TABLES[type]]?.find((row) => row.id === id);
    if (record) {
      const { openEntityForm } = await import("./admin/entityForm.js");
      await openEntityForm(type, record);
    }
  };
  const relatedGrid = root.querySelector("[data-related-grid]");
  if (relatedGrid) {
    const sortMembers = () => {
      const sort = root.querySelector("[data-member-sort]")?.value || "name";
      const rows = [...relatedArtists].sort((a, b) => {
        if (sort === "gender") return String(a.gender || "other").localeCompare(String(b.gender || "other")) || a.name.localeCompare(b.name);
        if (sort === "role") return String(a.membership.role || "").localeCompare(String(b.membership.role || "")) || a.name.localeCompare(b.name);
        if (sort === "joined") return String(a.membership.startDate || "9999").localeCompare(String(b.membership.startDate || "9999")) || a.name.localeCompare(b.name);
        if (["birth-oldest", "birth-youngest"].includes(sort)) {
          const one = a.birthDate || "9999-99-99", two = b.birthDate || "9999-99-99";
          if (!a.birthDate) return b.birthDate ? 1 : a.name.localeCompare(b.name);
          if (!b.birthDate) return -1;
          return one.localeCompare(two) * (sort === "birth-oldest" ? 1 : -1) || a.name.localeCompare(b.name);
        }
        return a.name.localeCompare(b.name);
      });
      relatedGrid.innerHTML = rows.map(entityCard).join("");
    };
    root.querySelector("[data-member-sort]")?.addEventListener("change", sortMembers);
    sortMembers();
  }
  root.refresh = async () => {
    const updated = await loadSnapshot();
    root.replaceWith(renderProfile(type, id, updated));
  };
  return root;
}
