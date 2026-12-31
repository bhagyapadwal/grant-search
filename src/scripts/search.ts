import { calendarLabels, californiaToday, daysUntil, sourceUpdate } from "../lib/dates";
import {
  award, findListings, fundingNames, readSearch, searchAddress, sources,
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

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function row(grant: Listing, info: GrantList["listingInfo"][string], today: string, grouped: boolean) {
  const article = element("article");
  const when = element("div", "", "when");
  const { date, kind, note } = grant.deadline;
  if (date) {
    const days = daysUntil(date, today);
    const labels = calendarLabels(date);
    const relative = days === 0 ? "Closes today" : days === 1 ? "Tomorrow" : `In ${days} days`;
    when.append(element("strong", grouped ? labels.short : labels.full),
      element("span", relative, days <= 7 ? "urgent" : "muted"));
  } else {
    when.append(element("strong", kind === "ongoing" ? "Ongoing" : "Deadline not listed"));
  }

  const body = element("div");
  const heading = element("h3");
  const link = element("a", grant.title);
  link.href = info.officialUrl;
  heading.append(link);
  const tags = element("div", "", "tags");
  for (const type of grant.fundingTypes) tags.append(element("span", fundingNames[type], type));
  body.append(heading, element("p", grant.agency, "agency"), tags);
  if (grant.alsoListedAt) {
    const other = element("a", `Also listed at ${grant.alsoListedAt.source === "federal" ? "Grants.gov" : "California Grants Portal"}`);
    other.href = grant.alsoListedAt.url;
    body.append(other);
  }
  if (info.eligibilityNotes || info.geography || (kind === "not-listed" && note)) {
    const details = element("details");
    details.append(element("summary", kind === "not-listed" && note ? "Eligibility and deadline notes" : "Eligibility"));
    if (info.eligibilityNotes) details.append(element("p", info.eligibilityNotes));
    if (info.geography) details.append(element("p", "Location: " + info.geography));
    if (kind === "not-listed" && note) details.append(element("p", "Deadline: " + note));
    body.append(details);
  }
  const amount = element("p", award(grant), "amount");
  if (!grant.amountMin && !grant.amountMax) amount.classList.add("muted");
  article.append(when, body, amount);
  return article;
}

function groupTitle({ deadline }: Listing) {
  if (deadline.date) return "Closing in " + calendarLabels(deadline.date).month;
  return deadline.kind === "ongoing" ? "Ongoing, no fixed deadline" : "Deadline not listed";
}

function showDates({ california, federal }: GrantList["lastUpdated"], today: string) {
  const ca = sourceUpdate(california, today);
  const us = sourceUpdate(federal, today);
  document.querySelector("#updates")!.textContent =
    `Last updated — California Grants Portal: ${ca.label}. Grants.gov: ${us.label}.`;
  const warning = document.querySelector<HTMLElement>("#warning")!;
  warning.hidden = !ca.stale && !us.stale;
  const names = [ca.stale && "California", us.stale && "Federal"].filter(Boolean);
  warning.textContent = names.join(" and ") + " listings may be out of date. Check the official page.";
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
  let today = californiaToday();
  let timer: number | undefined;
  let revision = 0;
  showDates(data.lastUpdated, today);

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
        const article = row(grant, data.listingInfo[grant.id], today, search.sort === "deadline");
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
  function checkDay() {
    const now = californiaToday();
    if (now === today) return;
    today = now;
    showDates(data.lastUpdated, today);
    update();
  }
  window.setInterval(checkDay, 60_000);
  window.addEventListener("pageshow", checkDay);
  document.addEventListener("visibilitychange", checkDay);
  update();
}

toggle.onclick = () => toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
fetchData<GrantList>("/grant-list.json").then(start).catch(() => {
  count.textContent = "Could not load listings. Reload the page to try again.";
});
