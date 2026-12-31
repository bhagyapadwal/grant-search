import { afterEach, expect, test, vi } from "vitest";
import { fetchCalifornia } from "../scripts/ingest/ca-portal";
import { convertCalifornia } from "../scripts/ingest/california";
import { grantSchema } from "../src/lib/schema";
import business from "./fixtures/california/business.json";
import size from "./fixtures/california/size.json";

const today = "2026-12-30";
const records = business.result.records;

function fixture(id: number) {
  const record = records.find(row => row.PortalID === id);
  if (!record) throw new Error("Missing California fixture " + id);
  return record;
}

test.each(records)("converts portal record $PortalID to the shared format", row => {
  const grant = convertCalifornia(row, today);
  expect(grantSchema.parse(grant)).toMatchObject({
    id: "ca-" + row.PortalID,
    source: "california",
    status: "open",
    title: row.Title,
    agency: row.AgencyDept,
    number: row.GrantID,
    officialUrl: "https://www.grants.ca.gov/?p=" + row.PortalID,
    guidelinesUrl: row.GrantURL,
    firstSeen: today,
    firstSeenOpen: today,
    sourceUpdated: row.LastUpdated.slice(0, 10),
  });
  expect(grant.shortText).toBe(grant.description.slice(0, 200).trimEnd());
});

test("keeps the loan tag, matching percentage and the agency's explanation", () => {
  const row = fixture(3309);
  expect(convertCalifornia(row, today)).toMatchObject({
    fundingTypes: ["loan"],
    matching: { required: true, note: "25%\n" + row.MatchingFundsNotes },
    amountMin: null,
    amountMax: null,
    contact: { name: "GHG Loans Team", email: "GHGReductions@calrecycle.ca.gov", phone: "1-916-341-6300" },
  });
});

test("preserves both funding types and an ongoing deadline", () => {
  expect(convertCalifornia(fixture(129153), today)).toMatchObject({
    fundingTypes: ["grant", "loan"],
    deadline: { kind: "ongoing", date: null, note: "Ongoing" },
    matching: { required: false, note: null },
    categories: ["Disaster Relief", "Business, Housing & Community"],
  });
});

test("uses the funding field for a grant with Loan Repayment in its title", () => {
  expect(convertCalifornia(fixture(162027), today).fundingTypes).toEqual(["grant"]);
});

test("keeps award ranges and original deadline times without shifting the day", () => {
  expect(convertCalifornia(fixture(195702), today)).toMatchObject({
    amountMin: 1_000_000,
    amountMax: 5_992_293,
    matching: { required: true, note: expect.stringContaining("20%") },
    opens: "2026-09-23",
    deadline: { kind: "date", date: "2027-01-19", note: "2027-01-19 23:59:00" },
    sourceUpdated: "2026-12-21",
  });
});

test.each([[191196, 1_000_000], [141033, 190_000]])("removes the $1 placeholder for %i", (id, max) => {
  expect(convertCalifornia(fixture(id), today)).toMatchObject({ amountMin: null, amountMax: max });
});

test("keeps percentages without notes and preserves eligibility and geography separately", () => {
  expect(convertCalifornia(fixture(175263), today).matching).toEqual({ required: true, note: "50%" });
  expect(convertCalifornia(fixture(195138), today)).toMatchObject({
    number: "GFO-26-901",
    matching: { required: true, note: "25%\nsee solicitation manual" },
    eligibilityNotes: "This solicitation is open to all public and private entities that meet the requirement.",
    geography: "See solicitation manual.",
    categories: ["Disadvantaged Communities", "Energy", "Science & Technology"],
  });
});

test("separates purpose from description and handles a contact without a name", () => {
  const row = fixture(195663);
  const grant = convertCalifornia(row, today);
  expect(grant.description).toContain("sustainable change.\n\nTo support a systems approach");
  expect(grant.contact).toEqual({ name: null, email: "cafarmtoschool@cdfa.ca.gov", phone: "1-916-516-2213" });
  expect(grant.matching).toEqual({ required: false, note: row.MatchingFundsNotes?.trim() });
  expect(grant.categories).toEqual(["Agriculture & Food", "Disadvantaged Communities", "Education & Workforce"]);
});

// Controlled variations on a real row exercise cases absent from the active sample.
test("keeps vague forecast wording and clears empty text and non-web links", () => {
  const grant = convertCalifornia({
    ...fixture(195138),
    Status: "Forecasted",
    OpenDate: "Late 2027",
    ApplicationDeadline: "None",
    GrantURL: "javascript:alert(1)",
    Purpose: "<p>None</p>",
  }, today);
  expect(grant).toMatchObject({
    status: "upcoming",
    opens: null,
    opensNote: "Late 2027",
    firstSeenOpen: null,
    deadline: { kind: "not-listed", date: null, note: null },
    guidelinesUrl: null,
  });
  expect(grant.description).toBe(fixture(195138).Description.trim());
});

afterEach(() => vi.unstubAllGlobals());

test("requests active and forecasted business grants and a separate unfiltered count", async () => {
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json(business))
    .mockResolvedValueOnce(Response.json(size));
  vi.stubGlobal("fetch", request);
  const result = await fetchCalifornia();
  expect(result.tableSize).toBe(2071);
  expect(result.listed).toBe(10);
  expect(result.grants).toHaveLength(10);
  expect(result.failures).toEqual([]);
  const queries = request.mock.calls.map(([url]) => {
    expect(url.origin + url.pathname).toBe("https://data.ca.gov/api/3/action/datastore_search_sql");
    return url.searchParams.get("sql");
  });
  expect(queries[0]).toContain('"ApplicantType" ILIKE \'%business%\'');
  expect(queries[0]).toContain('LOWER("Status") IN (\'active\', \'forecasted\')');
  expect(queries[1]).toBe('SELECT COUNT(*) FROM "111c8c88-21f6-453c-ae2c-b4785a0624f5"');
});

test("rejects failed API responses", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ...business, success: false })));
  await expect(fetchCalifornia()).rejects.toThrow();
});

test("reports a missing portal ID without losing valid rows", async () => {
  const invalid = { ...records[0], PortalID: null };
  const response = { success: true, result: { records: [invalid, records[1]] } };
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(Response.json(response))
    .mockResolvedValueOnce(Response.json(size)));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const result = await fetchCalifornia();
    expect(result.failures).toEqual([0]);
    expect(result.grants.map(g => g.id)).toEqual(["ca-" + records[1].PortalID]);
    expect(log).toHaveBeenCalledOnce();
  } finally {
    log.mockRestore();
  }
});
