import {
  loadSnapshot,
  createIndex,
  resolveFromIndex,
  winnerRefs,
} from "../../services/entityService.js";
import { saveAward } from "../../services/awardService.js";
import { songEligibilityForAward } from "../../services/awardValidation.js";
import { ENTITY_TABLES } from "../../data/catalog.js";
import { autocomplete } from "../../components/autocomplete.js";
import { modal, toast, awardCard } from "../../components/ui.js";
import { pickerItems, openEntityForm } from "./entityForm.js";
import { escapeHtml as e } from "../../utils/helpers.js";
export async function openAwardForm(existing = null, onSaved = () => {}, options = {}) {
  let data = await loadSnapshot(),
    category = null,
    winners = null;
  const form = document.createElement("form");
  form.className = "award-form";
  form.innerHTML =
    '<p class="small">01 Season & category → 02 Winners → 03 Preview & save</p><label>Season<select name="seasonId" required>' +
    [...data.seasons]
      .sort((a, b) => b.year - a.year)
      .map(
        (s) =>
          '<option value="' +
          e(s.id) +
          '">' +
          s.year +
          " · " +
          e(s.title) +
          "</option>",
      )
      .join("") +
    '</select></label><div data-category></div><div data-dynamic></div><div data-preview aria-live="polite"></div><p class="form-error" role="alert"></p><button class="button" type="submit">Save historical result</button>';
  if (existing) form.elements.seasonId.value = existing.seasonId;
  else if (options.seasonId) form.elements.seasonId.value = options.seasonId;
  const categoryPicker = autocomplete({
    label: "Category",
    items: pickerItems(["category"], data),
    onChange: (items) => {
      category = items[0] || null;
      renderDynamic();
    },
  });
  form.querySelector("[data-category]").append(categoryPicker.element);
  const dynamic = form.querySelector("[data-dynamic]"),
    preview = form.querySelector("[data-preview]");
  function eligibleItems(types) {
    const index = createIndex(data);
    const eligibility = songEligibilityForAward(index, form.elements.seasonId.value, category.id, existing);
    return pickerItems(types, data).filter((item) => {
      if (item.entityType === "song") return !eligibility(item);
      return !category.winnerPersonType || item.entityType !== "idol" ||
        index.idols.get(item.id)?.personType === category.winnerPersonType;
    });
  }
  function input() {
    return {
      ...(existing || {}),
      seasonId: form.elements.seasonId.value,
      categoryId: category?.id,
      winnerType: category?.winnerType,
      slot: dynamic.querySelector("[name=slot]")?.value || "",
      winners: (winners?.getValue() || []).map((w) => ({
        id: w.id,
        type: w.entityType,
      })),
    };
  }
  function renderPreview() {
    if (!category || !winners?.getValue().length) {
      preview.innerHTML = "";
      return;
    }
    const season = data.seasons.find(
      (s) => s.id === form.elements.seasonId.value,
    );
    preview.innerHTML =
      '<p class="eyebrow">PREVIEW</p>' +
      awardCard({
        category,
        categoryName: category.displayName,
        tier: category.tier,
        year: season?.year,
        winners: winners.getValue(),
        slot: input().slot,
      });
  }
  function renderDynamic(selection = null, slot = null) {
    dynamic.innerHTML = "";
    winners = null;
    preview.innerHTML = "";
    if (!category) return;
    const structure = category.winnerStructure,
      types =
        category.winnerType === "mixedEntity"
          ? Object.keys(ENTITY_TABLES)
          : [category.winnerType === "pair" ? "idol" : category.winnerType];
    if (["maleFemale", "userGenderSlots"].includes(structure)) {
      const slots =
        structure === "maleFemale"
          ? ["male", "female"]
          : (category.userSlots || ["user1", "user2"]).flatMap((user) => [
              user + "_male",
              user + "_female",
            ]);
      const label = document.createElement("label");
      label.innerHTML =
        'Result slot<select name="slot">' +
        slots
          .map((s) => '<option value="' + e(s) + '">' + e(s) + "</option>")
          .join("") +
        "</select>";
      dynamic.append(label);
      if (slot) label.querySelector("select").value = slot;
      else if (existing?.slot) label.querySelector("select").value = existing.slot;
      else if (options.slot) label.querySelector("select").value = options.slot;
      label.querySelector("select").onchange = renderPreview;
    }
    const hint = document.createElement("p");
    hint.className = "small";
    hint.textContent =
      structure === "pair"
        ? "Choose exactly two different winners. This is one shared award."
        : structure === "multiple"
          ? "Choose all winners. They share one award result."
          : ["maleFemale", "userGenderSlots"].includes(structure)
            ? "Each slot is a separate award result."
            : "Choose one winner.";
    dynamic.append(hint);
    if (types.includes("song")) {
      const year = data.seasons.find((season) => season.id === form.elements.seasonId.value)?.year;
      if (year) {
        const songHint = document.createElement("p");
        songHint.className = "small";
        songHint.textContent = `Songs must have a release date in ${year - 1} or ${year} and no wins in earlier seasons.`;
        dynamic.append(songHint);
      }
    }
    const items = eligibleItems(types);
    const eligibleKeys = new Set(items.map((item) => item.entityType + ":" + item.id));
    winners = autocomplete({
      label: "Winners",
      items,
      multiple: true,
      onChange: renderPreview,
    });
    dynamic.append(winners.element);
    const quick = document.createElement("div");
    quick.className = "quick-create";
    quick.innerHTML =
      '<span class="small">Missing someone?</span>' +
      types
        .map(
          (t) =>
            '<button class="text-link" type="button" data-type="' +
            t +
            '">+ Add ' +
            e(category.winnerPersonType || t) +
            "</button>",
        )
        .join("");
    quick.querySelectorAll("button").forEach(
      (button) =>
        (button.onclick = async () => {
          await openEntityForm(button.dataset.type, null, async () => {
            data = await loadSnapshot();
            if (button.isConnected && winners) winners.setItems(eligibleItems(types));
          }, category.winnerPersonType ? { personType: category.winnerPersonType } : {});
        }),
    );
    dynamic.append(quick);
    if (selection) {
      winners.setValue(selection.filter((item) => eligibleKeys.has(item.entityType + ":" + item.id)));
    } else if (existing?.categoryId === category.id && existing.seasonId === form.elements.seasonId.value) {
      const index = createIndex(data);
      winners.setValue(
        winnerRefs(existing).map((ref) =>
          resolveFromIndex(ref.type, ref.id, index),
        ),
      );
    }
    renderPreview();
  }
  if (existing || options.categoryId) {
    const categoryId = existing?.categoryId || options.categoryId;
    category =
      pickerItems(["category"], data).find(
        (c) => c.id === categoryId,
      ) || data.categories.find((c) => c.id === categoryId);
    categoryPicker.setValue(
      category ? [{ ...category, name: category.displayName }] : [],
    );
    renderDynamic();
  }
  form.elements.seasonId.onchange = () => {
    renderDynamic(winners?.getValue() || [], input().slot);
  };
  const dialog = modal(
    existing ? "Edit award result" : "Register an award",
    form,
  );
  form.onsubmit = async (event) => {
    event.preventDefault();
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    try {
      await saveAward(input());
      dialog.close();
      toast("Historical result saved.");
      await onSaved();
      window.dispatchEvent(new Event("catalog-changed"));
    } catch (error) {
      form.querySelector(".form-error").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  };
  return dialog;
}
