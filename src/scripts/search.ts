import { calendarLabels } from "../lib/dates";
import { element, row } from "./row";
import { watchDates } from "./dates";
import {
  findListings, readSearch, searchAddress, sources,
  type GrantList, type Listing, type SearchIndex, type Source,
} from "../lib/search";

const form = document.querySelector<HTMLFormElement>("#search")!;
const keyword = document.querySelector<HTMLInputElement>("#keyword")!;
const sort = document.querySelector<HTMLSelectElement>("#sort")!;
const toggle = document.querySelector<HTMLButtonElement>("#toggle")!;
const clear = document.querySelector<HTMLButtonElement>("#clear")!;
const more = document.querySelector<HTMLButtonElement>("#more")!;
const count = document.querySelector("#count")!;
const tabs = document.querySelectorAll<HTMLButtonElement>('[role="tab"]');
const pageSize = 12;

function groupTitle({ deadline }: Listing) {
  if (deadline.date) return "Closing in " + calendarLabels(deadline.date).month;
  return deadline.kind === "ongoing" ? "Ongoing, no fixed deadline" : "Deadline not listed";
}

async function fetchData<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  return response.json();
}

let index: Promise<SearchIndex> | undefined;
async function loadIndex() {
  const text = await fetchData<SearchIndex>("/grant-search.json");
  for (const id in text) text[id] = text[id].toLowerCase();
  return text;
}

const initial = new URLSearchParams(location.search);
form.onsubmit = event => event.preventDefault();
// Restore only values the form can display, including repeated categories and types.
for (const control of form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select")) {
  const { name, value } = control;
  if (control instanceof HTMLInputElement && control.type === "checkbox") {
    control.checked = name === "unlisted" ? initial.get(name) !== "no" : initial.getAll(name).includes(value);
  } else {
    control.value = initial.get(name) ?? "";
    if (control instanceof HTMLSelectElement && control.selectedIndex < 0) control.selectedIndex = 0;
  }
}

function start(data: GrantList) {
  let tab = readSearch(initial).tab;
  let today: string;
  let timer: number | undefined;
  let revision = 0;

  function reset() {
    const order = sort.value;
    form.reset();
    sort.value = order;
    keyword.focus();
    update();
  }

  function choose(source: Source) {
    tab = source;
    update();
    document.getElementById(tab)!.focus();
  }

  function empty(other: Source, matches: number) {
    const message = element("div", "", "empty");
    message.append(element("h2", `No ${sources[tab]} listings match`),
      element("p", "Try fewer words or remove a filter."));
    if (matches) {
      const link = element("a", `See ${matches} ${sources[other]} ${matches === 1 ? "match" : "matches"}`, "primary");
      link.href = "?" + searchAddress(new FormData(form), other);
      link.onclick = event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        choose(other);
      };
      message.append(link);
    }
    const button = element("button", "Clear filters", "text");
    button.type = "button";
    button.onclick = reset;
    message.append(button);
    return message;
  }

  async function update() {
    window.clearTimeout(timer);
    const request = ++revision;
    const params = searchAddress(new FormData(form), tab);
    const search = readSearch(params);
    const filtered = [...params.keys()].some(key => key !== "tab" && key !== "sort");
    history.replaceState(null, "", params.size ? "?" + params : location.pathname);
    const other = tab === "california" ? "federal" : "california";
    for (const button of tabs) {
      const selected = button.id === tab;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      document.getElementById(button.id + "-results")!.hidden = !selected;
    }
    const list = document.querySelector(`#${tab}-results .list`)!;
    list.replaceChildren();
    more.hidden = true;
    clear.hidden = !filtered;
    let text: SearchIndex = {};
    if (search.query) {
      count.textContent = "Searching…";
      try {
        text = await (index ??= loadIndex().catch(error => {
          index = undefined;
          throw error;
        }));
      } catch {
        if (revision !== request) return;
        count.textContent = "Could not load search text. Try again or clear filters.";
        for (const button of tabs) button.querySelector("span")!.textContent = "–";
        return;
      }
      if (revision !== request) return;
    }

    const results = findListings(data.grants, search, today, text);
    for (const button of tabs) {
      button.querySelector("span")!.textContent = String(results[button.id as Source].length);
    }
    const rows = results[tab];
    const label = tab === "california" ? "California" : "federal";
    count.textContent = `${rows.length} ${filtered ? "matching" : "open"} ${label} listing${rows.length === 1 ? "" : "s"}`;
    if (search.min > search.max) {
      count.textContent = "Choose a minimum amount no higher than the maximum.";
      return;
    }
    if (!rows.length) {
      clear.hidden = true;
      list.append(empty(other, results[other].length));
      return;
    }

    let shown = 0;
    let group = "";
    function appendPage() {
      const start = shown;
      for (const grant of rows.slice(start, start + pageSize)) {
        if (search.sort === "deadline" && group !== groupTitle(grant)) {
          group = groupTitle(grant);
          list.append(element("h2", group));
        }
        const article = row({ ...grant, ...data.listingInfo[grant.id] }, today, search.sort === "deadline");
        list.append(article);
        if (start && shown === start) article.querySelector("a")!.focus();
        shown++;
      }
      more.hidden = shown === rows.length;
      more.textContent = `Show more (${rows.length - shown} left)`;
    }
    more.onclick = appendPage;
    appendPage();
  }

  for (const button of tabs) {
    button.onclick = () => choose(button.id as Source);
    button.onkeydown = event => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      if (event.key === "Home") choose("california");
      else if (event.key === "End") choose("federal");
      else choose(tab === "california" ? "federal" : "california");
    };
  }
  clear.onclick = reset;
  form.oninput = event => {
    if (event.target !== keyword) {
      update();
      return;
    }
    revision++;
    window.clearTimeout(timer);
    timer = window.setTimeout(update, 150);
  };
  form.onsubmit = event => {
    event.preventDefault();
    update();
  };
  watchDates(data.lastUpdated, day => {
    today = day;
    update();
  });
}

toggle.onclick = () => toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
fetchData<GrantList>("/grant-list.json").then(start).catch(() => {
  for (const button of tabs) button.querySelector("span")!.textContent = "–";
  count.textContent = "Could not load listings. Reload the page to try again.";
});
