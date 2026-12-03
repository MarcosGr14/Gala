import { modal, awardCard } from "../components/ui.js";
import { revealGold } from "../components/motion.js";
import { attachAwardShare } from "../components/shareAward.js";
import { escapeHtml as e } from "../utils/helpers.js";
export function startPresentation(awards) {
  if (!awards.length) return;
  const content = document.createElement("div"),
    dialog = modal("Gala presentation", content);
  dialog.classList.add("presentation");
  const v2 = document.documentElement.dataset.glVersion === "v2";
  if (v2) dialog.classList.add("gl-presentation-v2");
  let position = 0;
  const shown = new Set();
  function render() {
    dialog.classList.remove("gl-reveal-dialog");
    const active = document.activeElement;
    const navFocus = v2 && content.contains(active)
      ? ["[data-prev]", "[data-next]"].find((selector) => active.matches(selector))
      : null;
    const award = awards[Math.floor(position / 3)],
      step = position % 3;
    content.innerHTML =
      '<div class="presentation-slide"' + (v2 ? ' data-presentation-step="' + step + '"' : "") + '>' +
      (step === 0
        ? '<p class="eyebrow">' +
          e(award.year) +
          " · " +
          e(award.tier) +
          "</p><h1>" +
          e(award.categoryName) +
          "</h1>"
        : step === 1
          ? "<h1>And the winner is…</h1>"
          : awardCard(award)) +
      '</div><div class="actions"><button class="button secondary" data-prev ' +
      (!position ? "disabled" : "") +
      '>← Previous</button><span class="small">' +
      "Award " + (Math.floor(position / 3) + 1) + " of " + awards.length +
      " · Slide " + (step + 1) + " of 3" +
      '</span><button class="button" data-next>' +
      (position === awards.length * 3 - 1 ? "Finish" : "Next →") +
      "</button></div>" +
      (v2 && step === 2 ? '<div class="actions gl-presentation-share gl-share-actions"><button class="button secondary" type="button" data-presentation-share>Share award card ↗</button><span class="small" role="status"></span></div>' : "");
    if (v2 && step === 2) {
      attachAwardShare(content.querySelector("[data-presentation-share]"), {
        title: award.categoryName, winners: award.winners.map((winner) => winner.name).join(" & "), year: award.year,
      });
      if (award.tier === "daesang" && !shown.has(award.id)) {
        shown.add(award.id);
        dialog.classList.add("gl-reveal-dialog");
        revealGold(dialog);
      }
    }
    content.querySelector("[data-prev]").onclick = () => {
      position = Math.max(0, position - 1);
      render();
    };
    if (navFocus) {
      const focused = content.querySelector(navFocus);
      (focused.disabled ? content.querySelector("[data-next]") : focused).focus({ preventScroll: true });
    }
    content.querySelector("[data-next]").onclick = () => {
      if (position === awards.length * 3 - 1) {
        dialog.close();
        return;
      }
      position++;
      render();
    };
  }
  dialog.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
      content
        .querySelector(
          event.key === "ArrowRight" ? "[data-next]" : "[data-prev]",
        )
        .click();
    }
  });
  render();
}
