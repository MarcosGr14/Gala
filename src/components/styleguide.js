import { createIndex, populateAward } from "../services/entityService.js";
import { awardCard, empty, heading, modal, page, skeleton, toast } from "./ui.js";

export function renderStyleguide(data) {
  const index = createIndex(data);
  const recent = [...data.awardResults].sort((a, b) =>
    (index.seasons.get(b.seasonId)?.year || 0) - (index.seasons.get(a.seasonId)?.year || 0),
  );
  const examples = ["regular", "daesang"]
    .map((tier) => recent.find((result) => index.categories.get(result.categoryId)?.tier === tier))
    .filter(Boolean)
    .map((result) => awardCard(populateAward(result, index), { winnerDetails: true }));
  const view = page(
    heading("DESIGN SYSTEM", "Gala components.", "Component previews. Award cards use the archive’s recorded results.") +
    `<section aria-labelledby="gl-guide-controls">
      <h2 id="gl-guide-controls">Actions and feedback</h2>
      <div class="actions">
        <button type="button" class="button" data-example="dialog">Open dialog</button>
        <button type="button" class="button secondary" data-example="success">Success toast</button>
        <button type="button" class="button secondary" data-example="error">Error toast</button>
        <button type="button" class="button secondary" data-example="info">Info toast</button>
        <button type="button" class="button" disabled>Disabled action</button>
      </div>
      <div class="actions gl-guide-pills"><span class="badge">Music</span><span class="badge">Performance</span><span class="badge">Entertainment</span></div>
    </section>
    <section aria-labelledby="gl-guide-cards"><h2 id="gl-guide-cards">Award cards</h2>
      <div class="card-grid">${examples.join("") || empty("No awards available.", "Examples appear when the archive has recorded results.")}</div>
    </section>
    <section aria-labelledby="gl-guide-states"><h2 id="gl-guide-states">Empty and loading</h2>
      ${empty("Nothing here yet.", "Recorded winners will appear here.")}${skeleton("Example loading state")}
    </section>`, "gl-styleguide",
  );
  view.querySelector('[data-example="dialog"]').onclick = () => {
    const body = document.createElement("p");
    body.textContent = "This preview leaves the archive as it is.";
    modal("Archive dialog", body);
  };
  view.querySelector('[data-example="success"]').onclick = () => toast("Success notification.");
  view.querySelector('[data-example="error"]').onclick = () => toast("Error notification.", true);
  view.querySelector('[data-example="info"]').onclick = () => toast("Information notification.", "info");
  return view;
}
