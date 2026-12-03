const colorPreference = "(prefers-color-scheme: dark)";
const desktopQuery = "(min-width: 1100px)";
const icons = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20.9 13.4A9 9 0 0 1 10.6 3.1a9 9 0 1 0 10.3 10.3Z"/>',
  menu: '<path d="M4 8h16M4 16h16"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  account: '<circle cx="12" cy="8" r="3"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/>',
};

const icon = (name) => '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">' + icons[name] + '</svg>';

export function enhanceSiteShell(app) {
  const root = document.documentElement;
  if (root.dataset.glVersion !== "v2") return;

  const displayFont = document.createElement("link");
  displayFont.rel = "stylesheet";
  displayFont.href = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,600..900&display=swap&text=" +
    encodeURIComponent("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 &.,—–:!?+’'/-");
  const koreanFonts = document.createElement("link");
  koreanFonts.rel = "stylesheet";
  koreanFonts.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+KR&family=Noto+Serif+KR&display=swap&text=" + encodeURIComponent("시상식");
  document.head.append(displayFont, koreanFonts);

  const header = app.querySelector(".site-header");
  const nav = header.querySelector("nav");
  const footer = app.querySelector(".site-footer");
  const slot = document.createElement("div");
  slot.className = "gl-header-slot";
  header.before(slot);
  slot.append(header);
  header.querySelector(".brand-mark").setAttribute("aria-hidden", "true");
  nav.classList.add("gl-desktop-nav");

  const accountLink = nav.querySelector('[data-route="admin"]');
  accountLink.remove();
  const indicator = document.createElement("span");
  indicator.className = "gl-nav-indicator";
  indicator.setAttribute("aria-hidden", "true");
  const mobileLinks = nav.innerHTML;
  nav.append(indicator);

  const actions = document.createElement("div");
  actions.className = "gl-header-actions";
  actions.innerHTML = `
    <span class="gl-sync-summary" aria-hidden="true" hidden></span>
    <button type="button" class="gl-shell-button gl-theme-toggle" aria-label="Dark mode" aria-pressed="false">
      <span class="gl-sun">${icon("sun")}</span><span class="gl-moon">${icon("moon")}</span>
    </button>
    <details class="gl-account">
      <summary class="gl-shell-button" aria-label="Account">${icon("account")}</summary>
      <div class="gl-account-links"></div>
    </details>
    <button type="button" class="gl-shell-button gl-menu-trigger" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded="false" aria-controls="gl-mobile-navigation">${icon("menu")}</button>`;
  const edition = header.querySelector(".header-edition");
  edition.replaceWith(actions);
  actions.prepend(edition);
  const account = actions.querySelector(".gl-account");
  const accountLinks = actions.querySelector(".gl-account-links");
  accountLinks.append(accountLink);

  const menu = document.createElement("dialog");
  menu.className = "gl-mobile-menu";
  menu.id = "gl-mobile-navigation";
  menu.setAttribute("aria-label", "Site navigation");
  menu.innerHTML = `
    <div class="gl-menu-top"><span class="brand">KPOP GALA</span>
    <button type="button" class="gl-shell-button" aria-label="Close navigation" autofocus>${icon("close")}</button></div>
    <nav aria-label="Main navigation">${mobileLinks}</nav>`;
  slot.after(menu);
  const menuTrigger = actions.querySelector(".gl-menu-trigger");
  const desktop = matchMedia(desktopQuery);
  menuTrigger.addEventListener("click", () => {
    account.open = false;
    menu.showModal();
    menuTrigger.setAttribute("aria-expanded", "true");
  });
  menu.querySelector("button").addEventListener("click", () => menu.close());
  menu.addEventListener("close", () => menuTrigger.setAttribute("aria-expanded", "false"));
  desktop.addEventListener("change", () => {
    if (desktop.matches && menu.open) {
      menu.close();
      header.querySelector(".brand").focus();
    }
  });
  menu.querySelector("nav").addEventListener("click", (event) => {
    if (!event.target.closest("a")) return;
    menu.close();
    app.querySelector("main").focus();
  });
  accountLinks.addEventListener("click", (event) => {
    if (!event.target.closest("a")) return;
    account.open = false;
    account.querySelector("summary").focus();
  });
  account.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !account.open) return;
    account.open = false;
    account.querySelector("summary").focus();
  });
  document.addEventListener("pointerdown", (event) => {
    if (account.open && !account.contains(event.target)) account.open = false;
  });

  const toggle = actions.querySelector(".gl-theme-toggle");
  const scheme = matchMedia(colorPreference);
  let userColor;
  try { userColor = localStorage.getItem("gl_color"); } catch {}
  const setColor = (color) => {
    root.dataset.theme = color;
    toggle.setAttribute("aria-pressed", String(color === "dark"));
  };
  setColor(root.dataset.theme);
  toggle.addEventListener("click", () => {
    userColor = root.dataset.theme === "dark" ? "light" : "dark";
    setColor(userColor);
    try { localStorage.setItem("gl_color", userColor); } catch {}
  });
  scheme.addEventListener("change", () => {
    if (!["light", "dark"].includes(userColor)) setColor(scheme.matches ? "dark" : "light");
  });

  const footerNav = document.createElement("nav");
  footerNav.setAttribute("aria-label", "Footer navigation");
  footerNav.append(...["gala", "artists", "categories", "records"].map((route) =>
    nav.querySelector('[data-route="' + route + '"]').cloneNode(true),
  ));
  const attribution = footer.querySelector(".tmdb-attribution");
  const footerCopy = footer.querySelectorAll(":scope > span");
  footerCopy[0].textContent = "Made with ♥ for the fandom";
  footerCopy[1].innerHTML = 'GALA <span aria-hidden="true">·</span> <span class="gl-korean" lang="ko">시상식</span> <span aria-hidden="true">·</span> 2024 — 2026';
  footerCopy[0].className = "gl-footer-dedication";
  footerCopy[1].className = "gl-footer-edition";
  const footerStatus = document.createElement("span");
  footerStatus.className = "gl-sync-summary";
  footerStatus.setAttribute("aria-hidden", "true");
  footerStatus.hidden = true;
  attribution.before(footerNav, footerStatus);

  const updateNav = () => {
    const active = nav.querySelector("[aria-current]");
    indicator.hidden = !active;
    if (!active) return;
    indicator.style.transform = `translateX(${active.offsetLeft}px) scaleX(${active.offsetWidth})`;
  };
  new ResizeObserver(updateNav).observe(nav);
  document.fonts.ready.then(updateNav);
  const compactHeader = () => header.classList.toggle("gl-header-compact", window.scrollY > 32);
  window.addEventListener("scroll", compactHeader, { passive: true });
  compactHeader();

  return {
    accountLinks,
    updateNav,
    attachStatus(status) {
      const headerStatus = actions.querySelector(".gl-sync-summary");
      const reflectStatus = () => {
        const message = (status.firstElementChild?.textContent || status.textContent).trim();
        const synced = message === "Cloud archive · Synced";
        const loading = message === "Loading cloud archive…";
        for (const summary of [headerStatus, footerStatus]) {
          summary.hidden = !message;
          summary.textContent = synced ? "Synced" : loading ? "Syncing" : "Sync issue";
          summary.dataset.sync = synced ? "ok" : loading ? "loading" : "warning";
          summary.title = message;
        }
        status.classList.toggle("gl-sync-announcement", synced);
      };
      new MutationObserver(reflectStatus).observe(status, { childList: true, characterData: true, subtree: true });
      reflectStatus();
    },
  };
}
