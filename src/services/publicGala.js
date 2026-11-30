import { decodeCloudArchive, GALA_LOGIN_PATH, GALA_SESSION_PATH, PUBLIC_GALA_PATH, PUBLIC_GALA_TABLES } from "./cloudArchiveCodec.js";
import { page, heading } from "../components/ui.js";

export async function hasGalaSession() {
  const response = await fetch(GALA_SESSION_PATH, { cache: "no-store" });
  return response.ok && (await response.json()).admin === true;
}

export async function signOutOfGala() {
  const response = await fetch(GALA_LOGIN_PATH, { method: "DELETE" });
  if (!response.ok) throw new Error("Could not sign out. Try again.");
  location.assign("/#home");
  location.reload();
}

export function renderGalaLogin() {
  const root = page(heading("ADMIN", "Sign in to Gala") +
    '<form class="entity-form"><label>Administrator key<input type="password" name="password" autocomplete="current-password" required></label><p class="form-error" role="alert"></p><button class="button" type="submit">Sign in</button></form>');
  const form = root.querySelector("form");
  form.onsubmit = async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const errorLabel = form.querySelector(".form-error");
    errorLabel.textContent = "";
    button.disabled = true;
    try {
      const response = await fetch(GALA_LOGIN_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: form.elements.password.value.trim() }),
      });
      if (!response.ok) throw new Error(response.status === 401 ? "Incorrect administrator key." : "Sign-in is unavailable. Try again.");
      location.reload();
    } catch (error) {
      errorLabel.textContent = error.message;
      button.disabled = false;
    }
  };
  return root;
}

export async function startPublicGala(onUpdate, onError) {
  let etag = "", loading = false;
  async function refresh() {
    if (loading) return;
    loading = true;
    try {
      const response = await fetch(PUBLIC_GALA_PATH, { headers: etag ? { "If-None-Match": etag } : {} });
      if (response.status === 304) return;
      if (!response.ok) throw new Error("The public Gala archive is temporarily unavailable.");
      const archive = await response.json();
      const data = await decodeCloudArchive(archive.manifest, archive.blobs, PUBLIC_GALA_TABLES);
      etag = response.headers.get("ETag") || "";
      onUpdate({ ...data, nominations: [], auditLog: [] });
    } catch (error) {
      onError(error);
    } finally {
      loading = false;
    }
  }
  await refresh();
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 30_000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
  window.addEventListener("online", refresh);
}
