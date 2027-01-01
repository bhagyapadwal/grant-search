import { changeSaved, prefix, readBookmark, type Bookmark } from "../lib/saved";

function showState(button: HTMLButtonElement) {
  let saved = false;
  try {
    saved = !!readBookmark(button.dataset.save!);
  } catch {
    // Still allow a retry or replacement of a damaged entry.
  }
  button.setAttribute("aria-pressed", String(saved));
  const label = saved ? "Saved" : "Save";
  button.querySelector("span")!.textContent = label;
  button.setAttribute("aria-label", label + " " + button.dataset.title);
}

function refresh() {
  document.querySelectorAll<HTMLButtonElement>("button[data-save]").forEach(showState);
}

window.addEventListener("pageshow", refresh);
window.addEventListener("storage", event => {
  if (!event.key || event.key.startsWith(prefix)) refresh();
});

export function saveButton(bookmark: Bookmark) {
  const control = document.createElement("div");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "save";
  button.dataset.save = bookmark.id;
  button.dataset.title = bookmark.title;
  button.innerHTML = '<svg viewBox="0 0 14 16" aria-hidden="true"><path d="M2 1.5h10v13l-5-4-5 4z"/></svg><span></span>';
  const error = document.createElement("p");
  error.setAttribute("role", "alert");
  error.className = "urgent";
  button.onclick = () => {
    const save = button.getAttribute("aria-pressed") !== "true";
    error.textContent = "";
    try {
      changeSaved(bookmark, save);
      showState(button);
    } catch {
      error.textContent = save ? "Could not save in this browser." : "Could not remove this grant.";
    }
  };
  showState(button);
  control.append(button, error);
  return control;
}
