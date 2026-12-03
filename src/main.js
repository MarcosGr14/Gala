import "./css/variables.css";
import "./css/global.css";
import "./css/layout.css";
import "./css/cards.css";
import "./css/forms.css";
import "./css/tokens.css";
import "./css/siteShell.css";
import "./css/components-v2.css";
import "./css/archive-v2.css";
import "./css/catalog-v2.css";
import "./css/motion-v2.css";
import "./css/admin-v2.css";
import { cloudMode, db, unifiedMode } from "./data/db.js";
import { loadSnapshot } from "./services/entityService.js";
import { renderHome } from "./views/home.js";
import { renderGala } from "./views/gala.js";
import { page, heading, empty, openAwardWinner, skeleton } from "./components/ui.js";
import { galaIntro, installAwardTilt, routeCurtain, turnAwardCard } from "./components/motion.js";
import { enhanceSiteShell } from "./components/siteShell.js";
const app = document.querySelector("#app");
app.innerHTML =
  '<a href="#view-container" class="skip-link">Skip to content</a><header class="site-header"><a class="brand" href="#home" aria-label="KPop Gala home"><span class="brand-mark">✦</span><span>KPOP GALA<small>HALL OF FAME</small></span></a><nav aria-label="Main navigation">' +
  [
    ["home", "Home"],
    ["gala", "Gala"],
    ["artists", "Artists"],
    ["groups", "Groups"],
    ["actors", "Actors"],
    ["dramas", "Dramas"],
    ["categories", "Categories"],
    ["records", "Records"],
    ["admin", "Admin"],
  ]
    .map(
      ([route, label]) =>
        '<a href="#' + route + '" data-route="' + route + '">' + label + "</a>",
    )
    .join("") +
  '</nav><span class="header-edition">EST. 2024</span></header><main id="view-container" tabindex="-1"></main><footer class="site-footer"><a class="brand" href="#home">✦ KPOP GALA</a><span>A living archive of unforgettable music.</span><span>2024 — PRESENT</span><a class="tmdb-attribution" href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer"><strong>TMDB</strong><small>This product uses the TMDB API but is not endorsed or certified by TMDB.</small></a></footer><div id="toasts" aria-live="polite"></div>';
const shell = enhanceSiteShell(app);
const guideRequested = shell && new URLSearchParams(location.search).get("styleguide") === "1";
if (shell) {
  document.querySelector("main").innerHTML = skeleton();
  if (!guideRequested) galaIntro();
  installAwardTilt();
  document.addEventListener("click", (event) => {
    const flip = event.target.closest("[data-turn-award]");
    if (flip) return turnAwardCard(flip);
    const trigger = event.target.closest("[data-show-winner]");
    if (trigger) openAwardWinner(trigger);
  });
}
let request = 0;
let renderedHash;
let canEdit = !unifiedMode;
let publicData;
let publicError;
let publicGala;
document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  document.querySelector("main").focus();
});
async function navigate() {
  const current = ++request,
    container = document.querySelector("main");
  container.setAttribute("aria-busy", "true");
  try {
    const [route = "home", part, id] = (location.hash.slice(1) || "home")
      .split("/")
      .map(decodeURIComponent);
    if (unifiedMode && !canEdit && route !== "admin" && !publicData)
      throw new Error(publicError?.message || "Loading the public archive…");
    const data = canEdit ? await loadSnapshot() : publicData;
    if (current !== request) return;
    let view;
    const showGuide = guideRequested && !location.hash;
    if (showGuide) {
      const { renderStyleguide } = await import("./components/styleguide.js");
      if (current !== request) return;
      view = renderStyleguide(data);
    } else if (route === "home") view = renderHome(data);
    else if (["artists", "groups", "actors", "dramas"].includes(route)) {
      const { renderDirectory } = await import("./views/directory.js");
      if (current !== request) return;
      view = renderDirectory(({ groups: "group", actors: "actors", dramas: "drama" })[route] || "idol", data);
    } else if (route === "categories" || route === "category") {
      const { renderCategories, renderCategoryProfile } = await import("./views/categories.js");
      if (current !== request) return;
      view = route === "categories" ? renderCategories(data) : renderCategoryProfile(part, data);
    } else if (route === "gala") view = renderGala(data, part);
    else if (route === "profile") {
      const { renderProfile } = await import("./views/profile.js");
      if (current !== request) return;
      view = renderProfile(part, id, data, canEdit);
    } else if (route === "records") {
      const { renderRecords } = await import("./views/records.js");
      if (current !== request) return;
      view = renderRecords(data);
    } else if (route === "admin") {
      if (!canEdit) view = publicGala.renderGalaLogin();
      else {
        const { renderAdmin } = await import("./views/admin.js");
        if (current !== request) return;
        view = renderAdmin(data);
      }
    } else
      view = page(
        heading("ARCHIVE", "Page not found.") +
          empty(
            "This page is not in the archive.",
            "Use the navigation to continue exploring.",
          ),
      );
    container.firstElementChild?.cleanup?.();
    container.replaceChildren(view);
    if (view.restoreState) view.restoreState();
    else window.scrollTo(0, 0);
    document.querySelectorAll("[data-route]").forEach((link) => {
      if (!showGuide && link.dataset.route === route)
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    shell?.updateNav();
    if (shell && !showGuide) {
      if (renderedHash !== undefined && renderedHash !== location.hash && route !== "admin") routeCurtain(view);
      renderedHash = location.hash;
    }
    document.title =
      (showGuide ? "Components" : route === "home"
        ? "Hall of Fame"
        : route.charAt(0).toUpperCase() + route.slice(1)) + " · KPop Gala";
  } catch (error) {
    container.replaceChildren(
      page(heading("SOMETHING WENT WRONG", "The archive could not load.")),
    );
    const detail = document.createElement("p");
    detail.className = "page";
    detail.textContent = error.message;
    container.append(detail);
  } finally {
    if (current === request) container.removeAttribute("aria-busy");
  }
}
window.addEventListener("hashchange", () => {
  navigate();
});
window.addEventListener("catalog-changed", () => {
  const view = document.querySelector("main > .page");
  if (view?.refresh) view.refresh().catch(() => navigate());
  else navigate();
});
document.addEventListener(
  "error",
  (event) => {
    if (event.target instanceof HTMLImageElement) {
      if (event.target.classList.contains("photo-backdrop")) {
        event.target.remove();
        return;
      }
      const parent = event.target.parentElement;
      if (parent?.classList.contains("photo")) {
        const fallback = document.createElement("span");
        fallback.className = "monogram";
        fallback.textContent = (event.target.alt || "KG")
          .slice(0, 2)
          .toUpperCase();
        parent.replaceChildren(fallback);
      } else event.target.hidden = true;
    }
  },
  true,
);
db.on("versionchange", () => db.close());
async function start() {
  if (unifiedMode) {
    publicGala = await import("./services/publicGala.js");
    canEdit = await publicGala.hasGalaSession().catch(() => false);
    if (!canEdit) {
      await publicGala.startPublicGala((data) => {
        publicData = data;
        if (location.hash !== "#admin") navigate();
      }, (error) => {
        publicError = error;
        if (!publicData && location.hash !== "#admin") navigate();
      });
      return navigate();
    }
  }
  await db.open();
  if (cloudMode) {
    const status = document.createElement("p");
    status.className = "small cloud-sync-status";
    status.setAttribute("role", "status");
    status.textContent = "Loading cloud archive…";
    document.querySelector("main").before(status);
    shell?.attachStatus(status);
    const { startCloudSync } = await import("./services/cloudSync.js");
    await startCloudSync(db, status);
    if (unifiedMode) {
      const logout = document.createElement("button");
      logout.type = "button";
      logout.className = "text-link";
      logout.textContent = "Sign out";
      logout.onclick = () => publicGala.signOutOfGala().catch((error) => {
        logout.textContent = error.message;
      });
      (shell?.accountLinks || document.querySelector(".site-header nav")).append(logout);
    }
  }
  return navigate();
}
start().catch(() => navigate());
