import { calendarLabels, compareDays, deadlineTiming } from "../lib/dates";
import { changeSaved, prefix, readSaved, savedDirectory, savedListing } from "../lib/saved";
import { fundingNames } from "../lib/search";
import { watchDates } from "./dates";

const list = document.querySelector<HTMLElement>("#saved")!;
const count = document.querySelector<HTMLElement>("#count")!;
const error = document.querySelector("#storage-error")!;
const { california, federal } = document.querySelector<HTMLElement>("#updates")!.dataset;
const directory = savedDirectory(list.dataset.pages ?? "", Number(list.dataset.count));
let today: string;

function render() {
  list.replaceChildren();
  error.textContent = "";
  let saved;
  try {
    saved = readSaved();
  } catch {
    count.textContent = "Could not read saved grants. Check this browser’s storage settings.";
    return;
  }
  const { bookmarks, damaged } = saved;
  if (damaged) error.textContent = "Some saved grants could not be read.";
  count.textContent = bookmarks.length
    ? `${bookmarks.length} saved listing${bookmarks.length === 1 ? "" : "s"}`
    : damaged ? "" : "No saved grants yet. Choose Save on a listing to keep it here.";

  const listings = bookmarks.map(bookmark => savedListing(bookmark, directory, today));
  listings.sort((a, b) => {
    if (a.deadline && b.deadline) return compareDays(a.deadline, b.deadline);
    return Number(!a.deadline) - Number(!b.deadline);
  });
  for (const [index, listing] of listings.entries()) {
    const { title, href, deadline, status, current } = listing;
    const article = document.createElement("article");
    const body = document.createElement("div");
    const heading = document.createElement("h2");
    if (href) {
      const link = document.createElement("a");
      link.href = href;
      link.textContent = title;
      heading.append(link);
    } else {
      heading.textContent = title;
    }
    const tags = document.createElement("div");
    tags.className = "tags";
    const state = document.createElement("strong");
    state.textContent = status;
    tags.append(state);
    for (const type of current?.fundingTypes ?? []) {
      const tag = document.createElement("span");
      tag.className = type;
      tag.textContent = fundingNames[type];
      tags.append(tag);
    }
    body.append(heading, tags);
    const when = document.createElement("p");
    const upcoming = current?.status === "upcoming" || status === "Expected deadline passed";
    const label = !href ? "Deadline when saved" : upcoming ? "Expected deadline" : "Deadline";
    when.textContent = deadline ? `${label}: ${calendarLabels(deadline).full}`
      : current?.deadline.kind === "ongoing" ? "Ongoing"
      : upcoming ? "Expected deadline not announced" : "Deadline not listed";
    if (deadline && status === "Open") when.append(document.createElement("br"), deadlineTiming(deadline, today).relative);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "save";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", "Remove " + title + " from Saved");
    remove.onclick = () => {
      try {
        changeSaved(listing, false);
      } catch {
        error.textContent = "Could not remove this grant from this browser.";
        return;
      }
      render();
      const buttons = list.querySelectorAll("button");
      (buttons[index] ?? buttons[index - 1] ?? count).focus();
    };
    article.append(body, when, remove);
    list.append(article);
  }
}

watchDates({ california: california ?? null, federal: federal ?? null }, day => {
  today = day;
  render();
});
window.addEventListener("pageshow", event => {
  if (event.persisted) render();
});
window.addEventListener("storage", event => {
  if (!event.key || event.key.startsWith(prefix)) render();
});
