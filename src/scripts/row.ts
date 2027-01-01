import { calendarLabels, deadlineTiming, forecastNames } from "../lib/dates";
import { award, fundingNames, sources, type GrantList, type Listing } from "../lib/search";
import { saveButton } from "./save";

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

export function row(grant: Listing & GrantList["listingInfo"][string], today: string, grouped: boolean) {
  const article = element("article");
  const when = element("div", "", "when");
  const { date, kind, note } = grant.deadline;
  const upcoming = grant.status === "upcoming";
  if (upcoming) when.append(element("span", "Expected deadline", "muted"));
  if (date) {
    const { relative, urgent } = deadlineTiming(date, today);
    const labels = calendarLabels(date);
    when.append(element("strong", grouped ? labels.short : labels.full),
      element("span", relative, urgent ? "urgent" : "muted"));
  } else {
    when.append(element("strong", kind === "ongoing" ? "Ongoing" : upcoming ? "Not announced" : "Deadline not listed"));
  }

  const body = element("div");
  const heading = element(upcoming ? "h2" : "h3");
  const link = element("a", grant.title);
  link.href = `/grants/${grant.id}/`;
  heading.append(link);
  const tags = element("div", "", "tags");
  for (const type of grant.fundingTypes) tags.append(element("span", fundingNames[type], type));
  body.append(heading, element("p", grant.agency, "agency"), tags);
  if (upcoming && grant.forecastLabel) {
    const opening = grant.opens ? calendarLabels(grant.opens).full : grant.opensNote || "Not announced";
    tags.prepend(element("strong", forecastNames[grant.forecastLabel]), element("span", sources[grant.source]));
    body.append(element("p", "Expected opening: " + opening));
  }
  if (grant.alsoListedAt) {
    const other = element("a", `Also listed at ${grant.alsoListedAt.source === "federal" ? "Grants.gov" : "California Grants Portal"}`);
    other.href = grant.alsoListedAt.url;
    body.append(other);
  }
  if (grant.eligibilityNotes || grant.geography || (kind === "not-listed" && note)) {
    const details = element("details");
    details.append(element("summary", kind === "not-listed" && note ? "Eligibility and deadline notes" : "Eligibility"));
    if (grant.eligibilityNotes) details.append(element("p", grant.eligibilityNotes));
    if (grant.geography) details.append(element("p", "Location: " + grant.geography));
    if (kind === "not-listed" && note) details.append(element("p", "Deadline: " + note));
    body.append(details);
  }
  const amount = element("p", award(grant), "amount");
  if (!grant.amountMin && !grant.amountMax) amount.classList.add("muted");
  article.append(when, body, amount, saveButton({ id: grant.id, title: grant.title, deadline: date }));
  return article;
}
