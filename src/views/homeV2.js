import { awardCard, empty, entityCard, entityHref, page, photo } from "../components/ui.js";
import { loadNearbyArchivePhotos } from "../components/archivePhotos.js";
import { escapeHtml as e } from "../utils/helpers.js";

export function renderHomeV2({ awards, latest, spotlight, totals, buildRankings }) {
  const winner = spotlight?.winners[0];
  const daesangs = awards.filter((award) => award.tier === "daesang").slice(0, 2);
  const recent = awards.slice(0, 6);
  const categories = [...new Set(awards.map((award) => award.categoryName))].slice(0, 8);
  const root = page(`
    <section class="gl-home-hero" aria-labelledby="gl-home-title">
      <div class="gl-home-intro">
        <p class="eyebrow">The official archive · 2024 — present</p>
        <h1 id="gl-home-title">KPOP<br>GALA <span>Hall of <em>Fame.</em></span></h1>
        <p class="lede">The artists. The moments. The legacy.</p>
        <div class="actions"><a class="button" href="#gala">Explore the Gala ↗</a><a class="text-link" href="#artists">Meet the artists →</a></div>
      </div>
      ${winner ? `<a class="gl-home-spotlight" href="${entityHref(winner)}">
        ${photo(winner, "", { eager: true, priority: true })}
        <div class="gl-spotlight-caption"><small>${e(spotlight.categoryName)} · ${e(spotlight.year)}</small>
        <strong>${e(spotlight.winners.map((person) => person.name).join(" & "))}</strong></div>
      </a>` : '<div class="gl-home-spotlight gl-spotlight-empty" aria-hidden="true">✦</div>'}
    </section>
    ${categories.length ? `<div class="gl-home-marquee"><div class="gl-marquee-window"><div class="gl-home-track">
      <div>${categories.map((name) => `<span><i aria-hidden="true">✦</i>${e(name)}</span>`).join("")}</div>
      <div aria-hidden="true">${categories.map((name) => `<span><i>✦</i>${e(name)}</span>`).join("")}</div>
    </div></div><button type="button" class="gl-shell-button gl-marquee-toggle" aria-label="Pause category ticker" aria-pressed="false">Ⅱ</button></div>` : ""}
    <dl class="gl-home-totals" aria-label="Archive totals">${totals.map(([label, value]) =>
      `<div><dt>${e(label)}</dt><dd data-count-to="${value}">${e(value.toLocaleString("en"))}</dd></div>`,
    ).join("")}</dl>
    <section class="gl-home-section" aria-labelledby="gl-recent-title">
      <div class="section-heading"><h2 id="gl-recent-title">The latest chapter.</h2><a class="text-link" href="#gala">View seasons ↗</a></div>
      ${awards.length ? `<div class="gl-recent-carousel">
        <ul class="gl-recent-track" tabindex="0" aria-label="Recent winners">${recent.map((award) => `<li>${awardCard(award, { deferImages: true })}</li>`).join("")}</ul>
        <div class="gl-carousel-controls"><button type="button" class="gl-shell-button" aria-label="Previous award" data-recent-prev disabled>←</button><span class="small" data-recent-count>1 / ${recent.length}</span><button type="button" class="gl-shell-button" aria-label="Next award" data-recent-next ${recent.length < 2 ? "disabled" : ""}>→</button></div>
      </div>` : empty("An archive waiting for its first winner.", "Register a result to begin the collection.")}
    </section>
    ${daesangs.length ? `<section class="gl-home-section gl-home-honors" aria-labelledby="gl-honors-title">
      <div class="section-heading"><h2 id="gl-honors-title">The highest honor.</h2></div>
      <div class="two-columns">${daesangs.map((award) => awardCard(award, { winnerDetails: true, deferImages: true })).join("")}</div>
    </section>` : ""}
    ${latest ? `<a href="#gala/${encodeURIComponent(latest.id)}" class="season-banner">
      <div><p class="eyebrow">Latest Gala</p><h2>${e(latest.title)}</h2><p>${e(latest.description || "Discover the winners. Relive the moments.")}</p></div>
      <span class="season-year" aria-hidden="true">${e(latest.year)}</span><span class="round-arrow" aria-hidden="true">↗</span>
    </a>` : ""}
    <div class="gl-home-rankings"></div>
    <nav class="gl-home-section" aria-label="Explore the archive">
      <div class="section-heading"><h2>Explore the archive.</h2></div>
      <ul class="gl-home-shortcuts">${[["artists","Artists"], ["groups","Groups"], ["actors","Actors"], ["dramas","Dramas"], ["categories","Categories"], ["records","Records"]]
        .map(([hash, label]) => `<li><a href="#${hash}">${label}<span aria-hidden="true">↗</span></a></li>`).join("")}</ul>
    </nav>`, "home gl-home-v2");
  const stopLoadingPhotos = loadNearbyArchivePhotos(root);
  const rankingSlot = root.querySelector(".gl-home-rankings");
  let stopRankingPhotos;
  const rankingObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    rankingObserver.disconnect();
    const { rankings, recordCards } = buildRankings();
    rankingSlot.innerHTML = `
    ${rankings.map(([title, rows]) => rows.length ? `<section class="gl-home-section">
      <div class="section-heading"><h2>${e(title)}</h2></div><div class="entity-grid">${rows.map((row) => entityCard(row, { defer: true })).join("")}</div>
    </section>` : "").join("")}
    <section class="gl-home-section" aria-labelledby="gl-record-title">
      <div class="section-heading"><h2 id="gl-record-title">Making history.</h2><a class="text-link" href="#records">All records ↗</a></div>
      <div class="two-columns">${recordCards.join("")}</div>
    </section>
    `;
    stopRankingPhotos = loadNearbyArchivePhotos(rankingSlot);
  }, { rootMargin: "320px" });
  rankingObserver.observe(rankingSlot);
  root.cleanup = () => {
    stopLoadingPhotos?.();
    rankingObserver.disconnect();
    stopRankingPhotos?.();
  };
  root.restoreState = () => {
    window.scrollTo(0, 0);
    const ticker = root.querySelector(".gl-home-marquee");
    const pause = ticker?.querySelector(".gl-marquee-toggle");
    if (pause) pause.onclick = () => {
      const paused = ticker.classList.toggle("is-paused");
      pause.setAttribute("aria-pressed", String(paused));
      pause.textContent = paused ? "▷" : "Ⅱ";
    };
    const track = root.querySelector(".gl-recent-track");
    if (!track) return;
    const items = [...track.children];
    const previous = root.querySelector("[data-recent-prev]");
    const next = root.querySelector("[data-recent-next]");
    const count = root.querySelector("[data-recent-count]");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const index = () => {
      const center = track.getBoundingClientRect().left + track.clientWidth / 2;
      return items.reduce((nearest, item, i) => {
        const distance = (node) => Math.abs(node.getBoundingClientRect().left + node.offsetWidth / 2 - center);
        return distance(item) < distance(items[nearest]) ? i : nearest;
      }, 0);
    };
    const update = () => {
      const current = index();
      previous.disabled = current === 0;
      next.disabled = current === items.length - 1;
      count.textContent = `${current + 1} / ${items.length}`;
      for (const [i, item] of items.entries()) item.classList.toggle("is-current", i === current);
    };
    const move = (by) => {
      const item = items[index() + by];
      if (item) track.scrollTo({ left: item.offsetLeft - (track.clientWidth - item.offsetWidth) / 2, behavior: motion.matches ? "instant" : "smooth" });
    };
    previous.onclick = () => move(-1);
    next.onclick = () => move(1);
    track.addEventListener("scroll", update, { passive: true });
    track.addEventListener("keydown", (event) => {
      if (event.target !== track || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    });
    const resize = new ResizeObserver(update);
    const carouselObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      carouselObserver.disconnect();
      resize.observe(track);
      update();
    }, { rootMargin: "180px" });
    carouselObserver.observe(track.parentElement);
    const stats = root.querySelector(".gl-home-totals");
    let frame;
    const countObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      countObserver.disconnect();
      if (motion.matches) return;
      const cells = [...stats.querySelectorAll("[data-count-to]")];
      const started = performance.now();
      const animate = (now) => {
        const progress = Math.min((now - started) / 600, 1);
        for (const cell of cells) {
          cell.textContent = Math.round(Number(cell.dataset.countTo) * (1 - (1 - progress) ** 3)).toLocaleString("en");
        }
        if (progress < 1) frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
    });
    countObserver.observe(stats);
    const cleanUpRankings = root.cleanup;
    root.cleanup = () => {
      cleanUpRankings();
      carouselObserver.disconnect();
      resize.disconnect();
      countObserver.disconnect();
      cancelAnimationFrame(frame);
    };
  };
  return root;
}
