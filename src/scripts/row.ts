import { calendarLabels, deadlineTiming, forecastNames, forecastOpening } from "../lib/dates";
import { award, displayText, federalEligibility, fundingNames, sources, type GrantList, type Listing } from "../lib/search";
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
  if (upcoming) {
    const opening = forecastOpening(grant.opens, grant.opensNote, grant.forecastLabel);
    when.append(element("span", opening.heading, "muted"), element("strong", opening.value));
    if (opening.tag) when.append(element("span", opening.tag, "not-open"));
  } else if (date) {
    const { relative, urgent } = deadlineTiming(date, today);
    const labels = calendarLabels(date);
    when.append(element("strong", grouped ? labels.short : labels.full),
      element("span", relative, urgent ? "urgent" : "muted"));
  } else {
    when.append(element("strong", kind === "ongoing" ? "Ongoing" : "Deadline not listed"));
  }

  const body = element("div");
  const heading = element(grouped || upcoming ? "h3" : "h2");
  const link = element("a", grant.title);
  link.href = `/grants/${grant.id}/`;
  heading.append(link);
  const tags = element("div", "", "tags");
  for (const type of grant.fundingTypes) tags.append(element("span", fundingNames[type], type));
  body.append(heading, element("p", grant.agency, "agency"), tags);
  if (upcoming && grant.forecastLabel) {
    const deadline = date ? calendarLabels(date).full : kind === "ongoing" ? "Ongoing" : "Not announced";
    tags.prepend(element("strong", forecastNames[grant.forecastLabel]), element("span", sources[grant.source]));
    body.append(element("p", "Expected deadline: " + deadline));
  }
  if (grant.alsoListedAt) {
    const other = element("a", `Also listed at ${grant.alsoListedAt.source === "federal" ? "Grants.gov" : "California Grants Portal"}`);
    other.href = grant.alsoListedAt.url;
    body.append(other);
  }
  if (grant.eligibilityNotes || grant.geography || (kind === "not-listed" && note)) {
    const details = element("details");
    const summary = element("summary", kind === "not-listed" && note ? "Eligibility and deadline notes" : "Eligibility");
    summary.ariaLabel = summary.textContent + " for " + grant.title;
    details.append(summary);
    if (grant.eligibilityNotes) {
      if (grant.source === "federal") details.append(element("p", federalEligibility));
      details.append(element("p", displayText(grant.eligibilityNotes)));
    }
    if (grant.geography) details.append(element("p", "Location: " + grant.geography));
    if (kind === "not-listed" && note) details.append(element("p", "Deadline: " + note));
    body.append(details);
  }
  const amount = element("p", award(grant), "amount");
  if (!grant.amountMin && !grant.amountMax) amount.classList.add("muted");
  article.append(when, body, amount, saveButton({ id: grant.id, title: grant.title, deadline: date }));
  return article;
}
