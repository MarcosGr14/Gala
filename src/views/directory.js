import { page, heading, entityCard, entityHref, photo, empty } from "../components/ui.js";
import { createIndex, resolveFromIndex } from "../services/entityService.js";

import { entityStatistics } from "../services/statistics.js";
import { loadNearbyArchivePhotos } from "../components/archivePhotos.js";
import { escapeHtml as e } from "../utils/helpers.js";

export function renderDirectory(type, data) {
  const v2 = document.documentElement.dataset.glVersion === "v2";
  const stateKey = `gala-directory-${type}`;
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(stateKey) || "{}"); } catch {}
  const index = createIndex(data),
    table = type === "group" ? "groups" : type === "drama" ? "dramas" : "idols";
  const entities = data[table]
    .filter((row) => !row.archivedAt && row.active !== false && (type !== "actors" || ["actor", "actress"].includes(row.personType)) && (type !== "idol" || !["actor", "actress"].includes(row.personType)))
    .map((row) => resolveFromIndex(type === "actors" ? "idol" : type, row.id, index));
  const root = page(
    heading(
      "THE PEOPLE BEHIND THE MUSIC",
      type === "group" ? "Groups." : type === "drama" ? "Dramas, series & documentaries." : type === "actors" ? "Actors." : "Artists.",
      "Explore the names and stories that make this archive.",
    ) +
      `<div class="toolbar directory-filters"><label class="search-label">Search the archive<input data-search type="search" placeholder="Find a name, group, or detail…" aria-label="Search ${type === "group" ? "groups" : type === "drama" ? "dramas" : type === "actors" ? "actors" : "artists"}"></label><label>${type === "group" ? "Group type" : type === "drama" ? "Format" : type === "actors" ? "Role" : "Gender"}<select data-kind-filter><option value="">All</option>${type === "group" ? '<option value="bg">Boy group</option><option value="gg">Girl group</option><option value="mixed">Mixed group</option><option value="band">Band</option><option value="subunit">Subunit</option>' : type === "drama" ? '<option value="drama">Drama</option><option value="series">Series</option><option value="film">Film</option><option value="variety">Variety</option><option value="documentary">Documentary</option><option value="web series">Web series</option>' : type === "actors" ? '<option value="actor">Actor</option><option value="actress">Actress</option>' : '<option value="female">Female</option><option value="male">Male</option><option value="other">Other / unspecified</option>'}</select></label><label>Sort<select data-sort><option value="name">Name A–Z</option><option value="name-desc">Name Z–A</option>${type === "group" ? '<option value="gender">Gender, then name</option><option value="oldest">Oldest debut</option><option value="newest">Newest debut</option><option value="type">Group type</option>' : type === "actors" || type === "idol" ? '<option value="birth-oldest">Oldest first</option><option value="birth-youngest">Youngest first</option>' : type === "drama" ? '<option value="oldest">Earliest release</option><option value="newest">Latest release</option>' : '<option value="gender">Gender</option><option value="oldest">Oldest debut</option><option value="newest">Newest debut</option>'}</select></label><span class="small" data-count></span></div><div class="entity-grid" data-results></div>`,
    v2 ? "gl-directory" : "",
  );
  root.dataset.directoryType = type;
  root.querySelector("[data-search]").value = saved.query || "";
  const kindSelect = root.querySelector("[data-kind-filter]");
  const resultGrid = root.querySelector("[data-results]");
  kindSelect.value = saved.kind || "";
  root.querySelector("[data-sort]").value = saved.sort || "name";
  const documentaryDramaIds = new Set(type === "drama"
    ? (data.documentaries || []).filter((row) => !row.archivedAt && row.active !== false).map((row) => row.dramaId)
    : []);
  const records = new Map(data[table].map((row) => [row.id, row]));
  const normalized = (value) => String(value || "").toLocaleLowerCase();
  const pills = new Map();
  const cardStats = new Map();
  const entitiesById = new Map(entities.map((entity) => [entity.id, entity]));
  let stopPhotos;
  if (v2) {
    const filters = document.createElement("div");
    filters.className = "gl-directory-pills";
    filters.setAttribute("role", "group");
    const kindLabel = kindSelect.closest("label");
    filters.setAttribute("aria-label", kindLabel.firstChild.textContent.trim());
    for (const option of kindSelect.options) {
      const pill = document.createElement("button");
      pill.className = "badge";
      pill.type = "button";
      pill.textContent = option.textContent;
      pill.onclick = () => {
        if (kindSelect.value === option.value) return;
        kindSelect.value = option.value;
        render(true);
      };
      filters.append(pill);
      pills.set(option.value, pill);
    }
    kindLabel.hidden = true;
    root.querySelector(".directory-filters").after(filters);
    root.querySelector("[data-count]").setAttribute("role", "status");

    const revealStats = (event) => {
      const card = event.target.closest("[data-photocard]");
      const label = card?.querySelector(".gl-photocard-stats");
      if (!label || label.textContent) return;
      const id = card.dataset.photocard;
      const entity = entitiesById.get(id);
      let wins = cardStats.get(id);
      if (!wins) {
        wins = entityStatistics(entity.entityType, id, data, index);
        cardStats.set(id, wins);
      }
      const total = entity.entityType === "group" ? wins.totalLegacyAwards : wins.directWins;
      const daesangs = entity.entityType === "group" ? wins.legacyDaesangs : wins.directDaesangs;
      label.textContent = `${total} ${total === 1 ? "win" : "wins"} · ${daesangs} ${daesangs === 1 ? "Daesang" : "Daesangs"}`;
    };
    resultGrid.addEventListener("pointerover", revealStats);
    resultGrid.addEventListener("focusin", revealStats);
  }

  function card(entity, position) {
    if (!v2) return entityCard(entity, { eager: position < 6, priority: position === 0 });
    const record = records.get(entity.id);
    const documentary = documentaryDramaIds.has(entity.id);
    const groupType = type === "group" ? pills.get(record?.type)?.textContent : "";
    const subtitle = documentary && record?.format && record.format !== "documentary"
      ? record.format + " · documentary"
      : groupType || entity.subtitle;
    const color = type === "group" && /^#[0-9a-f]{6}$/i.test(record?.color || "") ? record.color : "";
    return `<a class="entity-card gl-photocard" href="${entityHref(entity)}" data-photocard="${e(entity.id)}"${color ? ' style="--gl-group-color:' + color + '"' : ""}>
      ${photo(entity, "", { eager: position < 4, defer: position >= 4, priority: position === 0, fit: "contain", backdrop: true })}
      <div class="card-copy"><span class="eyebrow">${e(subtitle)}</span><h3>${e(entity.name)}</h3><span class="gl-photocard-stats"></span></div>
    </a>`;
  }

  function render(animate = false) {
    const query = normalized(root.querySelector("[data-search]").value.trim());
    const kind = kindSelect.value;
    for (const [value, pill] of pills) pill.setAttribute("aria-pressed", String(value === kind));
    const sort = root.querySelector("[data-sort]").value;
    try { sessionStorage.setItem(stateKey, JSON.stringify({ ...saved, query: root.querySelector("[data-search]").value, kind, sort })); } catch {}
    const rows = entities
      .filter((entity) => {
        const record = records.get(entity.id);
        const filterValue = type === "group" ? record?.type : type === "drama" ? record?.format : type === "actors" ? record?.personType : record?.gender || "other";
        const isDocumentary = documentaryDramaIds.has(entity.id);
        const searchable = [
          entity.name,
          entity.subtitle,
          record?.realName,
          record?.nationality,
          record?.description,
          ...(Array.isArray(record?.searchAliases) ? record.searchAliases : []),
          record?.roles,
          record?.type,
          record?.format,
          isDocumentary ? "documentary" : "",
          record?.originalTitle,
          record?.genre,
          record?.network,
          record?.personType,
          record?.gender,
          record?.birthDate,
          record?.debutDate,
        ].map(normalized).join(" ");
        return (!kind || kind === filterValue || (kind === "documentary" && isDocumentary)) && searchable.includes(query);
      })
      .sort((a, b) => {
        const first = records.get(a.id), second = records.get(b.id);
        if (sort === "name-desc") return b.name.localeCompare(a.name);
        if (sort === "gender") return normalized(first?.gender || "other").localeCompare(normalized(second?.gender || "other")) || a.name.localeCompare(b.name);
        if (sort === "type") return normalized(first?.type).localeCompare(normalized(second?.type)) || a.name.localeCompare(b.name);
        if (["oldest", "newest", "birth-oldest", "birth-youngest"].includes(sort)) {
          const birth = sort.startsWith("birth-");
          const direction = sort.endsWith("youngest") || sort === "newest" ? -1 : 1;
          const aDate = birth ? first?.birthDate : type === "drama" ? first?.releaseDate : first?.debutDate;
          const bDate = birth ? second?.birthDate : type === "drama" ? second?.releaseDate : second?.debutDate;
          if (!aDate) return bDate ? 1 : a.name.localeCompare(b.name);
          if (!bDate) return -1;
          return aDate.localeCompare(bDate) * direction || a.name.localeCompare(b.name);
        }
        return a.name.localeCompare(b.name);
      });
    root.querySelector("[data-count]").textContent = `${rows.length} ${rows.length === 1 ? "entry" : "entries"}`;
    const positions = new Map();
    if (v2 && animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const node of [...resultGrid.querySelectorAll("[data-photocard]")].slice(0, 24)) {
        positions.set(node.dataset.photocard, node.getBoundingClientRect());
      }
    }
    stopPhotos?.();
    resultGrid.innerHTML = rows.length
      ? rows.map(card).join("")
      : empty(
          type === "group" ? "No groups found." : type === "drama" ? "No dramas found." : type === "actors" ? "No actors found." : "No artists found.",
          "Adjust the filters or add an entry in Admin.",
        );
    if (v2) stopPhotos = loadNearbyArchivePhotos(resultGrid);
    if (positions.size) {
      for (const node of [...resultGrid.querySelectorAll("[data-photocard]")].slice(0, 24)) {
        const previous = positions.get(node.dataset.photocard);
        if (!previous) continue;
        const current = node.getBoundingClientRect();
        const x = previous.left - current.left, y = previous.top - current.top;
        if (Math.abs(x) <= 350 && Math.abs(y) <= 240 && (x || y)) {
          node.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }], { duration: 180, easing: "ease-out" });
        }
      }
    }
  }
  root.querySelectorAll("[data-search], [data-kind-filter], [data-sort]").forEach((control) =>
    control.addEventListener(control.matches("input") ? "input" : "change", (event) => render(event.type === "change")),
  );
  render();
  let scrollTimer;
  const stateController = new AbortController();
  window.addEventListener("scroll", () => {
    if (!root.isConnected) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      try { sessionStorage.setItem(stateKey, JSON.stringify({ query: root.querySelector("[data-search]").value, kind: root.querySelector("[data-kind-filter]").value, sort: root.querySelector("[data-sort]").value, scrollY: window.scrollY })); } catch {}
    }, 100);
  }, { passive: true, signal: stateController.signal });
  root.cleanup = () => {
    try { sessionStorage.setItem(stateKey, JSON.stringify({ query: root.querySelector("[data-search]").value, kind: root.querySelector("[data-kind-filter]").value, sort: root.querySelector("[data-sort]").value, scrollY: window.scrollY })); } catch {}
    stateController.abort();
    stopPhotos?.();
    clearTimeout(scrollTimer);
  };
  root.restoreState = () => requestAnimationFrame(() => window.scrollTo(0, Number(saved.scrollY) || 0));
  return root;
}
