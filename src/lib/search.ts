import { compareDays, daysUntil, forecastLabel, isBefore } from "./dates";
import type { compactList } from "./grants";

export type GrantList = ReturnType<typeof compactList>;
export type Listing = GrantList["grants"][number];
export type Source = Listing["source"];
export type SearchIndex = Record<string, string>;

export const sources = { california: "California", federal: "Federal" };
export const fundingNames = {
  grant: "Grant", loan: "Loan", "cooperative-agreement": "Cooperative agreement",
  contract: "Contract", other: "Other",
};
// True of every federal listing because the daily job asks Grants.gov only for codes 22, 23 and 99.
export const federalEligibility = "Grants.gov lists this as open to businesses or to any applicant. The agency adds these notes:";
export const amounts = [10000, 50000, 100000, 500000, 1000000, 5000000];

export function searchAddress(fields: FormData, source: Source) {
  const params = new URLSearchParams();
  for (const [key, value] of fields) {
    if (key !== "unlisted" && typeof value === "string" && value.trim()) params.append(key, value);
  }
  if (!fields.has("unlisted")) params.set("unlisted", "no");
  if (source !== "california") params.set("tab", source);
  return params;
}

// The search page keeps its tab, words and filters in its address.
export function searchReturn(referrer: string, origin: string): string {
  if (!URL.canParse(referrer)) return "/";
  const from = new URL(referrer);
  if (from.origin !== origin) return "/";
  if (from.pathname === "/") return "/" + from.search;
  if (from.pathname === "/upcoming/" || from.pathname === "/upcoming") return "/upcoming/";
  if (from.pathname === "/saved/" || from.pathname === "/saved") return "/saved/";
  return "/";
}

export function readSearch(params: URLSearchParams) {
  const tab: Source = params.get("tab") === "federal" ? "federal" : "california";
  const sort = params.get("sort");
  const deadline = params.get("deadline");
  const match = params.get("match");
  return {
    tab,
    sort: sort === "newest" || sort === "amount" ? sort : "deadline",
    query: params.get("q") ?? "",
    categories: params.getAll("category"),
    types: params.getAll("type"),
    agency: params.get("agency") ?? "",
    min: amounts.find(n => String(n) === params.get("min")) ?? 0,
    max: amounts.find(n => String(n) === params.get("max")) ?? Infinity,
    includeUnlisted: params.get("unlisted") !== "no",
    deadline: deadline === "30" || deadline === "90" || deadline === "ongoing" ? deadline : "",
    matching: match === "yes" ? true : match === "no" ? false : null,
  };
}

type Search = ReturnType<typeof readSearch>;

export function matchesAmount(grant: Listing, search: Search): boolean {
  const { amountMin, amountMax } = grant;
  if (search.min > search.max) return false;
  if (amountMin === null && amountMax === null) return search.includeUnlisted;
  return (amountMin ?? 0) <= search.max && (amountMax ?? Infinity) >= search.min;
}

export function matchesDeadline(grant: Listing, filter: string, today: string): boolean {
  const { date, kind } = grant.deadline;
  if (date && isBefore(date, today)) return false;
  if (!filter) return true;
  if (filter === "ongoing") return kind === "ongoing";
  return date !== null && daysUntil(date, today) <= Number(filter);
}

function compareListings(a: Listing, b: Listing, sort: string): number {
  if (sort === "newest") {
    // The schema requires firstSeenOpen for every open record.
    const order = compareDays(b.firstSeenOpen!, a.firstSeenOpen!);
    if (order) return order;
  }
  if (sort === "amount") {
    const order = (b.amountMax ?? b.amountMin ?? 0) - (a.amountMax ?? a.amountMin ?? 0);
    if (order) return order;
  }
  const left = a.deadline, right = b.deadline;
  if (left.date && right.date) return compareDays(left.date, right.date);
  if (left.date || right.date) return left.date ? -1 : 1;
  if (left.kind === right.kind) return 0;
  return left.kind === "ongoing" ? -1 : 1;
}

export function upcomingListings<T extends Listing>(grants: T[], today: string) {
  const upcoming: T[] = [];
  const delayed: T[] = [];
  for (const grant of grants) {
    if (grant.status !== "upcoming") continue;
    const label = forecastLabel(grant.opens, grant.deadline.date, grant.sourceUpdated, today);
    if (!label) continue;
    const section = label === "may-be-delayed" ? delayed : upcoming;
    section.push({ ...grant, forecastLabel: label });
  }
  upcoming.sort((a, b) => {
    if (a.opens && b.opens) return compareDays(a.opens, b.opens);
    return Number(!a.opens) - Number(!b.opens);
  });
  // Only a dated opening can have passed.
  delayed.sort((a, b) => compareDays(b.opens!, a.opens!));
  return { upcoming, delayed };
}

export function findListings(grants: Listing[], search: Search, today: string, index: SearchIndex) {
  const words = search.query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = grants.filter(g =>
    g.status === "open" &&
    matchesDeadline(g, search.deadline, today) &&
    (!search.categories.length || g.categories.some(c => search.categories.includes(c))) &&
    (!search.types.length || g.fundingTypes.some(t => search.types.includes(t))) &&
    (!search.agency || g.agency === search.agency) &&
    (search.matching === null || g.matching.required === search.matching) &&
    matchesAmount(g, search) &&
    words.every(word => index[g.id]?.includes(word))
  );
  matches.sort((a, b) => compareListings(a, b, search.sort));
  const results: Record<Source, Listing[]> = { california: [], federal: [] };
  for (const grant of matches) {
    results[grant.source].push(grant);
    if (grant.alsoListedAt) results[grant.alsoListedAt.source].push(grant);
  }
  return results;
}

// Source text sometimes uses nonbreaking spaces for indentation and several blank lines between paragraphs.
export function displayText(text: string) {
  return text.replace(/\u00a0{2,}/g, " ").replace(/\n{3,}/g, "\n\n");
}

export function money(value: number): string {
  return value >= 1e6 && value % 1e5 === 0
    ? `$${(value / 1e6).toLocaleString("en-US")} million`
    : `$${value.toLocaleString("en-US")}`;
}

export function award({ amountMin: min, amountMax: max }: Listing): string {
  if (min && max) return min === max ? money(min) : `${money(min)} to ${money(max)}`;
  if (max) return `Up to ${money(max)}`;
  if (min) return `From ${money(min)}`;
  return "Amount not listed";
}
