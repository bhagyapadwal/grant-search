import { describe, expect, test, vi } from "vitest";
import {
  archivedGrantSchema,
  grantSchema,
  mapCategories,
  type ArchivedGrant,
  type Grant,
} from "../src/lib/schema";

// Schema test inputs only. These are not responses from either grant source.
const common = {
  id: "fed-356893",
  source: "federal",
  title: "Test title",
  agency: "Test agency",
  officialUrl: "https://www.grants.gov/search-results-detail/356893",
  firstSeen: "2026-12-29",
  firstSeenOpen: "2026-12-30",
} as const;

const open: Grant = {
  ...common,
  status: "open",
  number: null,
  fundingTypes: ["cooperative-agreement"],
  categories: ["Energy", "Environment & Water"],
  shortText: "Test description",
  description: "Test description",
  eligibilityNotes: null,
  amountMin: null,
  amountMax: 1_000_000,
  matching: { required: null, note: null },
  opens: "2026-12-30",
  opensNote: null,
  deadline: { kind: "date", date: "2028-02-29", note: null },
  forecastLabel: null,
  geography: null,
  contact: { name: null, email: null, phone: null },
  alsoListedAt: null,
  guidelinesUrl: null,
  sourceUpdated: null,
};

describe("grant records", () => {
  test("accepts an open grant with a leap day deadline and only a maximum", () => {
    expect(grantSchema.parse(open)).toEqual(open);
  });

  test("preserves a vague forecast without guessing a date", () => {
    const upcoming: Grant = {
      ...open,
      status: "upcoming",
      firstSeenOpen: null,
      forecastLabel: "date-not-announced",
      opens: null,
      opensNote: "Late 2027",
      deadline: { kind: "not-listed", date: null, note: null },
      sourceUpdated: "2026-12-29",
    };
    expect(grantSchema.parse(upcoming)).toEqual(upcoming);
  });

  test("accepts a California grant and loan with an ongoing deadline and second listing", () => {
    const california: Grant = {
      ...open,
      id: "ca-195663",
      source: "california",
      officialUrl: "https://www.grants.ca.gov/?p=195663",
      alsoListedAt: { source: "federal", url: open.officialUrl },
      fundingTypes: ["grant", "loan"],
      categories: ["Other"],
      matching: { required: true, note: "25%" },
      amountMin: 100,
      amountMax: null,
      deadline: { kind: "ongoing", date: null, note: "Ongoing" },
    };
    expect(grantSchema.parse(california)).toEqual(california);
  });

  test.each([
    { id: "" },
    { id: "ca-195663" },
    { title: "  " },
    { agency: undefined },
    { officialUrl: "" },
    { officialUrl: "javascript:alert(1)" },
    { guidelinesUrl: "https:missing-slashes" },
    { alsoListedAt: { source: "federal", url: open.officialUrl } },
    { alsoListedAt: { source: "california", url: "file:///example" } },
    { fundingTypes: [] },
    { fundingTypes: ["unknown"] },
    { categories: ["Health"] },
    { description: "<p>Uncleaned text</p>" },
    { matching: { required: "25%", note: null } },
    { amountMin: -1 },
    { amountMax: 0 },
    { amountMin: 200, amountMax: 100 },
    { opens: "Late 2027" },
    { deadline: { kind: "date", date: "2026-02-29", note: null } },
    { deadline: { kind: "date", date: null, note: null } },
    { deadline: { kind: "ongoing", date: "2026-12-31", note: null } },
    { sourceUpdated: "2026-1-1" },
    { firstSeenOpen: null },
    { firstSeenOpen: "2026-12-28" },
    { status: "upcoming", forecastLabel: "expected" },
    { forecastLabel: "expected" },
  ])("rejects invalid fields %j", (changes) => {
    expect(grantSchema.safeParse({ ...open, ...changes }).success).toBe(false);
  });
});

test("validates archived records independently of active grant fields", () => {
  const archived: ArchivedGrant = {
    ...common,
    deadline: "2028-02-29",
    reason: "closed",
    archivedOn: "2028-03-01",
  };
  expect(archivedGrantSchema.parse(archived)).toEqual(archived);
  const removed = { ...archived, reason: "removed", deadline: null, firstSeenOpen: null };
  expect(archivedGrantSchema.parse(removed)).toEqual(removed);
  for (const changes of [
    { reason: "other" },
    { deadline: "2027-02-29" },
    { archivedOn: "2026-12-28" },
    { officialUrl: null },
  ]) {
    expect(archivedGrantSchema.safeParse({ ...archived, ...changes }).success).toBe(false);
  }
});

describe("shared categories", () => {
  test("splits California labels only at semicolons", () => {
    expect(mapCategories("california", "Law, Justice, and Legal Services; Employment, Labor & Training;"))
      .toEqual(["Law & Justice", "Education & Workforce"]);
  });

  test("groups federal aliases once and keeps the order of first appearance", () => {
    expect(mapCategories("federal", ["Housing", "Humanities", "Community Development"]))
      .toEqual(["Business, Housing & Community", "Arts & Libraries"]);
  });

  test("warns when a category is unknown to that source and keeps known categories", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(mapCategories("federal", ["Animal Services", "Agriculture"]))
        .toEqual(["Other", "Agriculture & Food"]);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("Animal Services"));
    } finally {
      warn.mockRestore();
    }
  });
});
