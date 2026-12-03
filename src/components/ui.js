import { revealGold } from "./motion.js";
import { attachAwardShare } from "./shareAward.js";
import { escapeHtml as e, safeUrl } from "../utils/helpers.js";
const themeV2 = () => document.documentElement.dataset.glVersion === "v2";

export function skeleton(label = "Loading archive…") {
  return `<div class="gl-skeleton page" role="status"><span class="visually-hidden">${e(label)}</span><div aria-hidden="true" class="gl-skeleton-heading"></div><div aria-hidden="true" class="card-grid"><i></i><i></i><i></i></div></div>`;
}

export function page(html, className = "") {
  const el = document.createElement("section");
  el.className = "page " + className;
  el.innerHTML = html;
  return el;
}
export function heading(kicker, title, description = "") {
  return `<header class="page-heading"><p class="eyebrow">${e(kicker)}</p><h1>${e(title)}</h1>${description ? '<p class="lede">' + e(description) + "</p>" : ""}</header>`;
}
export function empty(
  title = "The story starts here.",
  detail = "Add your first entry in Admin to bring this archive to life.",
) {
  const actionClass = themeV2() ? "button" : "text-link";
  return `<div class="empty"><span class="empty-star" aria-hidden="true">✦</span><h3>${e(title)}</h3><p>${e(detail)}</p><a class="${actionClass}" href="#admin">Open Admin ↗</a></div>`;
}
export function photo(entity, className = "", { eager = false, priority = false, defer = false, fit = entity.photoFit || "cover", backdrop = false } = {}) {
  const src = safeUrl(entity.image);
  const axis = (value) =>
    value === "" || value === null || value === undefined || !Number.isFinite(Number(value))
      ? 50
      : Math.max(0, Math.min(100, Number(value)));
  const position = fit === "contain" ? "50% 50%" : `${axis(entity.photoPositionX)}% ${axis(entity.photoPositionY)}%`;
  const source = (defer ? 'data-gl-src' : 'src') + '="' + e(src) + '"';
  const loading = ' loading="' + (eager ? "eager" : "lazy") + '" decoding="async"' + (priority ? ' fetchpriority="high"' : "");
  const background = src && backdrop
    ? '<img class="photo-backdrop" ' + source + ' alt=""' + loading + ' aria-hidden="true">'
    : "";
  return `<div class="photo ${className}${fit === "contain" ? " fit-contain" : ""}">${background}${src ? '<img ' + source + ' alt="' + e(entity.name) + '"' + loading + ' style="object-position:' + position + '">' : '<span class="monogram" aria-hidden="true">' + e(entity.name?.slice(0, 2).toUpperCase() || "KG") + "</span>"}</div>`;
}
export function entityHref(entity) {
  return (
    "#profile/" +
    encodeURIComponent(entity.entityType) +
    "/" +
    encodeURIComponent(entity.id)
  );
}
export function categoryHref(category) {
  return category?.id ? "#category/" + encodeURIComponent(category.id) : "#categories";
}
export function entityCard(entity, options = {}) {
  return `<a class="entity-card" href="${entityHref(entity)}">${photo(entity, "", options)}<div class="card-copy"><span class="eyebrow">${e(entity.subtitle)}</span><h3>${e(entity.name)}</h3><span class="text-link">Explore archive ↗</span></div></a>`;
}
const familyIcons = {
  MUSIC: '<path d="M7 16V5l11-2v11M7 6l11-2"/><ellipse cx="4.5" cy="16.5" rx="2.5" ry="2"/><ellipse cx="15.5" cy="14.5" rx="2.5" ry="2"/>',
  PERFORMANCE: '<path d="M3 15h4l3-8 4 11 3-7h4"/>',
  ENTERTAINMENT: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  FASHION: '<path d="M9 7a3 3 0 1 1 3 3v2m0 0 9 5v2H3v-2z"/>',
};
const sparkle = '<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>';

export function awardCard(award, { imageFit, backdrop = false, winnerDetails = false, deferImages = false, priorityImage = false, nominees } = {}) {
  const isDaesang = award.tier === "daesang";
  const v2 = themeV2();
  const family = award.category.family || "";
  const badgeIcon = isDaesang ? sparkle : (familyIcons[family.toUpperCase()] || sparkle);
  const badge = v2
    ? '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">' + badgeIcon + "</svg>" + e(isDaesang ? "Daesang" : family)
    : isDaesang ? "✦ DAESANG" : e(family);
  const shortcuts = award.winners.map((winner, index) =>
    '<a href="' + entityHref(winner) + '" aria-label="' + e(winner.name) + '">' +
    photo(winner, "", {
      fit: v2 ? "contain" : imageFit, backdrop: v2 || backdrop,
      defer: deferImages && !(priorityImage && index === 0),
      eager: priorityImage && index === 0, priority: priorityImage && index === 0,
    }) + "</a>",
  ).join("");
  const details = v2 && isDaesang && winnerDetails
    ? '<button class="gl-winner-button" type="button" data-show-winner aria-label="View winners for ' + e(award.categoryName) + '">Winner details ↗</button>'
    : "";
  const slot = award.slot ? '<span class="small">' + e(award.slot) + "</span>" : "";
  const flippable = v2 && Array.isArray(nominees);
  const turn = flippable ? '<button type="button" class="gl-turn-award" data-turn-award aria-label="Award information for ' + e(award.categoryName) + '">↻</button>' : "";
  const footer = v2 && (slot || details || turn) ? '<div class="gl-award-footer">' + slot + details + turn + "</div>" : slot;
  const back = flippable ? `<div class="gl-card-back" hidden>
    <div class="split"><span class="eyebrow">${e(award.year)} · ${e(family)}</span>
    <button type="button" class="gl-turn-award" data-turn-award aria-label="Return to award card">↻</button></div>
    <h3>${e(award.categoryName)}</h3>
    <p class="small">Nominees</p>${nominees.length ? '<ul>' + nominees.map((nominee) => '<li>' + e(nominee) + '</li>').join("") + '</ul>' : '<p>No nominations available.</p>'}
    <a class="text-link" href="${categoryHref(award.category)}">View category history ↗</a>
  </div>` : "";
  return `<article class="award-card ${isDaesang ? "daesang" : ""}"><div class="award-images">${shortcuts}</div><div class="card-copy"><div class="split"><a class="badge category-award-link" href="${categoryHref(award.category)}">${badge}</a><span class="small">${e(award.year)}</span></div><h3><a class="category-award-title" href="${categoryHref(award.category)}">${e(award.categoryName)}</a></h3><p class="award-winners">${award.winners.map((winner) => '<a href="' + entityHref(winner) + '">' + e(winner.name) + "</a>").join(" & ")}</p>${footer}</div>${back}</article>`;
}

export function openAwardWinner(trigger) {
  const card = trigger.closest(".award-card");
  const title = card.querySelector(".category-award-title").textContent;
  const content = document.createElement("div");
  content.className = "gl-winner-content";
  const media = card.querySelector(".award-images").cloneNode(true);
  for (const image of media.querySelectorAll("img[data-gl-src]")) {
    image.src = image.dataset.glSrc;
    delete image.dataset.glSrc;
  }
  const copy = card.querySelector(".card-copy").cloneNode(true);
  copy.querySelector("h3").remove();
  for (const button of copy.querySelectorAll("[data-show-winner], [data-turn-award]")) button.remove();
  const share = document.createElement("div");
  share.className = "actions gl-share-actions";
  share.innerHTML = '<button type="button" class="button secondary">Share award card ↗</button><span class="small" role="status"></span>';
  attachAwardShare(share.querySelector("button"), { title, winners: card.querySelector(".award-winners").textContent, year: card.querySelector(".split .small").textContent });
  content.append(media, copy, share);
  const dialog = modal(title, content);
  dialog.classList.add("gl-winner-modal", "gl-reveal-dialog");
  revealGold(dialog);
  content.addEventListener("click", (event) => {
    if (event.target.closest("a")) dialog.close();
  });
}

export function metric(value, label) {
  return `<div class="metric"><strong>${e(value ?? "—")}</strong><span>${e(label)}</span></div>`;
}
export function toast(message, error = false) {
  let region = document.querySelector("#toasts");
  if (!region) {
    region = document.createElement("div");
    region.id = "toasts";
    region.setAttribute("aria-live", "polite");
    document.body.append(region);
  }
  const el = document.createElement("div");
  el.className = "toast" + (error === "info" ? " info" : error ? " error" : "");
  const duration = themeV2() ? 4000 : 6000;
  el.textContent = message;
  region.append(el);
  setTimeout(() => el.remove(), duration);
}
export function modal(title, content) {
  const previous = document.activeElement,
    dialog = document.createElement("dialog");
  dialog.className = "modal";
  dialog.innerHTML =
    '<div class="modal-top"><h2 id="modal-' +
    crypto.randomUUID() +
    '">' +
    e(title) +
    '</h2><button class="icon-button" aria-label="Close dialog">×</button></div><div class="modal-content"></div>';
  dialog.setAttribute("aria-labelledby", dialog.querySelector("h2").id);
  dialog.querySelector(".modal-content").append(content);
  document.body.append(dialog);
  dialog.querySelector(".icon-button").onclick = () => dialog.close();
  dialog.addEventListener(
    "close",
    () => {
      dialog.remove();
      previous?.focus();
    },
    { once: true },
  );
  if (themeV2()) {
    dialog.setAttribute("aria-modal", "true");
    if (previous?.closest(".gl-admin, .gl-admin-dialog, [data-edit-profile]")) {
      dialog.classList.add("gl-admin-dialog");
    }
    const outside = (event) => {
      const bounds = dialog.getBoundingClientRect();
      return event.target === dialog &&
        (event.clientX < bounds.left || event.clientX > bounds.right ||
         event.clientY < bounds.top || event.clientY > bounds.bottom);
    };
    let backdropPressed = false;
    dialog.addEventListener("pointerdown", (event) => { backdropPressed = outside(event); });
    dialog.addEventListener("click", (event) => {
      if (backdropPressed && outside(event)) dialog.close();
      backdropPressed = false;
    });
  }
  dialog.showModal();
  return dialog;
}
export async function confirmModal(title, body, action = "Confirm") {
  return new Promise((resolve) => {
    const content = document.createElement("div");
    content.innerHTML =
      "<p>" +
      e(body) +
      '</p><div class="actions"><button class="button secondary" data-cancel>Cancel</button><button class="button" data-confirm>' +
      e(action) +
      "</button></div>";
    const dialog = modal(title, content);
    let confirmed = false;
    content.querySelector("[data-cancel]").onclick = () => dialog.close();
    content.querySelector("[data-confirm]").onclick = () => {
      confirmed = true;
      dialog.close();
    };
    dialog.addEventListener("close", () => resolve(confirmed), { once: true });
  });
}
