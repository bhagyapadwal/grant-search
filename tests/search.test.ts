import { expect, test } from "vitest";
import { convertCalifornia } from "../scripts/ingest/california";
import { convertFederal } from "../scripts/ingest/federal";
import { compactList, grantPages, loadGrants, searchText } from "../src/lib/grants";
import {
  award, displayText, findListings, matchesAmount, readSearch, searchAddress, searchReturn, type Listing,
} from "../src/lib/search";
import business from "./fixtures/california/business.json";
import undated from "./fixtures/federal/280970.json";
import wish from "./fixtures/federal/363546.json";
import forecast from "./fixtures/federal/364484.json";

const today = "2026-12-31";
const california = business.result.records.map(row => convertCalifornia(row, today));
const federal = [wish, forecast, undated].map(row => convertFederal(row.data, today));
const records = [...california, ...federal];
const text = Object.fromEntries(records.map(g => [
  g.id, [g.title, g.agency, g.number, g.description].join("\n").toLowerCase(),
]));
const search = (query: string) => readSearch(new URLSearchParams(query));
const ids = (rows: Listing[]) => rows.map(g => g.id);
const results = (query: string, day = today) => findListings(records, search(query), day, text);

test("display keeps paragraphs while collapsing oversized gaps from listings", () => {
  expect(displayText("1.\u00a0\u00a0\u00a0Public college\n\n\n\n\n2. City")).toBe("1. Public college\n\n2. City");
});

test("California opens first and only open listings count, including today's deadlines", () => {
  expect(search("")).toMatchObject({ tab: "california", sort: "deadline", includeUnlisted: true });
  const both = results("", "2027-01-08");
  expect(both.california).toHaveLength(9);
  expect(ids(both.federal)).toEqual(["fed-363546", "fed-280970"]);
  expect(ids(results("", "2027-01-09").federal)).toEqual(["fed-280970"]);
});

test("a cross-listed grant has one result per tab and keeps the second official link", () => {
  const alsoListedAt = { source: federal[0].source, url: federal[0].officialUrl };
  const crossListing = { ...california[0], alsoListedAt };
  const both = findListings([crossListing], search(""), today, {});
  expect(both).toEqual({ california: [crossListing], federal: [crossListing] });
});

test("all words match across title, number, agency and full description in any order", () => {
  expect(federal[0].shortText).not.toContain("coalition");
  const query = "q=COALITION++hrsa-27-072+administration+WISH";
  expect(ids(results(query).federal)).toEqual(["fed-363546"]);
  expect(results(query + "+fusion").federal).toHaveLength(0);
  expect(ids(results("q=GFO-26-502").california)).toEqual(["ca-195702"]);
});

test("several categories match any one, without duplicating grants", () => {
  expect(ids(results("category=Energy&category=Science+%26+Technology").california).sort())
    .toEqual(["ca-141033", "ca-175263", "ca-195138", "ca-195702", "ca-3309"]);
  expect(ids(results("category=Health+%26+Social+Services").federal)).toEqual(["fed-363546"]);
});

test("funding types include mixed awards, and agency is an exact filter", () => {
  expect(ids(results("type=loan").california)).toEqual(["ca-129153", "ca-3309"]);
  expect(ids(results("type=grant").california)).toContain("ca-129153");
  expect(ids(results("type=cooperative-agreement&type=other").federal)).toEqual(["fed-363546", "fed-280970"]);
  expect(ids(results("agency=CA+Energy+Commission").california)).toEqual(["ca-195702", "ca-195138", "ca-175263"]);
  expect(results("agency=Energy").california).toHaveLength(0);
});

test("matching distinguishes no from unknown", () => {
  expect(results("match=yes").california).toHaveLength(5);
  expect(results("match=no").california).toHaveLength(5);
  const unknown = { ...federal[0], matching: { required: null } };
  for (const choice of ["yes", "no"]) {
    expect(findListings([unknown], search("match=" + choice), today, {}).federal).toHaveLength(0);
  }
});

test("deadline windows include their last day, with ongoing and missing dates separate", () => {
  expect(ids(results("deadline=30", "2026-12-20").california)).toEqual(["ca-162027", "ca-195702"]);
  expect(ids(results("deadline=30", "2026-12-19").california)).toEqual(["ca-162027"]);
  expect(ids(results("deadline=90").california)).toEqual(["ca-162027", "ca-195702", "ca-195663"]);
  expect(results("deadline=ongoing").california).toHaveLength(6);
  expect(results("deadline=ongoing").federal).toHaveLength(0);
});

test("amount ranges overlap at a boundary, with either end missing or both unlisted", () => {
  const maximumOnly = federal[0];
  // Exercise an open upper end by dropping the maximum from a real two-sided award.
  const range = california.find(g => g.id === "ca-195702")!;
  const minimumOnly = { ...range, amountMax: null };
  expect(matchesAmount(maximumOnly, search("min=1000000"))).toBe(true);
  expect(matchesAmount(maximumOnly, search("min=5000000"))).toBe(false);
  expect(matchesAmount(minimumOnly, search("max=1000000"))).toBe(true);
  expect(matchesAmount(minimumOnly, search("max=500000"))).toBe(false);
  expect(matchesAmount(minimumOnly, search("min=5000000"))).toBe(true);
  expect(matchesAmount(range, search("max=500000"))).toBe(false);
  expect(results("min=5000000").california).toHaveLength(8);
  expect(ids(results("min=5000000&unlisted=no").california)).toEqual([range.id]);
  expect(results("min=5000000&max=10000").california).toHaveLength(0);
  expect(award(minimumOnly)).toBe("From $1 million");
  expect(award(maximumOnly)).toBe("Up to $1 million");
  expect(award(california[0])).toBe("Amount not listed");
});

test("sharing and reloading preserves both tab counts and all combined filters", () => {
  const fields = new FormData();
  fields.append("category", "Energy");
  fields.append("category", "Health & Social Services");
  fields.append("type", "cooperative-agreement");
  fields.append("type", "grant");
  fields.set("q", "coalition HRSA-27");
  fields.set("agency", federal[0].agency);
  fields.set("deadline", "30");
  fields.set("match", "no");
  fields.set("min", "500000");
  fields.set("max", "1000000");
  fields.set("sort", "amount");
  const params = searchAddress(fields, "federal");
  const restored = search(params.toString());
  expect(restored).toEqual({
    tab: "federal", sort: "amount", categories: ["Energy", "Health & Social Services"],
    types: ["cooperative-agreement", "grant"], query: "coalition HRSA-27",
    agency: federal[0].agency, deadline: "30", matching: false, min: 500000,
    max: 1000000, includeUnlisted: false,
  });
  const both = findListings(records, restored, today, text);
  expect(both.california).toHaveLength(0);
  expect(ids(both.federal)).toEqual(["fed-363546"]);
  const switched = searchAddress(fields, "california");
  expect(readSearch(switched).tab).toBe("california");
  expect(results(switched.toString())).toEqual(both);
  params.set("match", "yes");
  expect(results(params.toString()).federal).toHaveLength(0);
});

test("the default address omits blank filters and the checked amount box", () => {
  const fields = new FormData();
  fields.set("q", "  ");
  fields.set("unlisted", "on");
  fields.set("sort", "");
  expect(searchAddress(fields, "california").toString()).toBe("");
});

test("deadline groups put dated, ongoing and undated rows in order", () => {
  const alsoListedAt = { source: federal[0].source, url: federal[0].officialUrl };
  const mixed = [federal[2], { ...california[1], alsoListedAt }, federal[0]];
  expect(ids(findListings(mixed, search(""), today, {}).federal))
    .toEqual(["fed-363546", "ca-195138", "fed-280970"]);
  expect(ids(results("sort=amount").california).slice(0, 3)).toEqual(["ca-195702", "ca-191196", "ca-141033"]);
});

test("newest is first seen open even if the source posted it earlier", () => {
  const earlierSeen = convertCalifornia(business.result.records[2], "2026-12-29");
  const newlyOpen = { ...california[3], firstSeen: "2026-12-28" };
  expect(ids(findListings([earlierSeen, newlyOpen], search("sort=newest"), today, {}).california))
    .toEqual([newlyOpen.id, earlierSeen.id]);
});

test("the compact list keeps eligibility for every open row and leaves official links to the grant page", () => {
  const { grants } = loadGrants();
  const { listingInfo } = compactList();
  const index = searchText();
  const officialLinks = new Map(grantPages().map(({ params, props }) => [params.id, props.record.officialUrl]));
  const open = grants.filter(g => g.status === "open");
  expect(Object.keys(listingInfo)).toEqual(ids(open));
  for (const { id, officialUrl, eligibilityNotes, geography, description } of open) {
    expect(officialLinks.get(id)).toBe(officialUrl);
    expect(listingInfo[id]).toEqual({ eligibilityNotes, geography });
    expect(index[id]).toContain(description);
  }
});

test("the way back from a grant page keeps the search, but only from this site's search page", () => {
  const site = "https://example.org";
  expect(searchReturn(site + "/?category=Energy&tab=federal", site)).toBe("/?category=Energy&tab=federal");
  for (const other of ["", site + "/", site + "/grants/ca-1086/?x=1", "https://other.example/?q=water"]) {
    expect(searchReturn(other, site)).toBe("/");
  }
});
