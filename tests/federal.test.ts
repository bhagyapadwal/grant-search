import { readFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";
import { convertFederal } from "../scripts/ingest/federal";
import { federalList, fetchFederal } from "../scripts/ingest/grants-gov";
import { grantSchema } from "../src/lib/schema";

const today = "2026-12-30";
const posted = [280970, 356893, 363546, 364458, 364459];
const forecasted = [334551, 355936, 363324, 363398, 364484];

function fixture(id: number) {
  const path = new URL("./fixtures/federal/" + id + ".json", import.meta.url);
  return JSON.parse(readFileSync(path, "utf8")).data;
}

test.each([...posted, ...forecasted])("converts Grants.gov record %i", id => {
  const data = fixture(id);
  const grant = convertFederal(data, today);
  expect(grantSchema.parse(grant)).toMatchObject({
    id: "fed-" + id,
    source: "federal",
    number: data.opportunityNumber,
    title: data.opportunityTitle.replaceAll("&amp;", "&"),
    agency: data.agencyDetails.agencyName,
    status: posted.includes(id) ? "open" : "upcoming",
    firstSeen: today,
    firstSeenOpen: posted.includes(id) ? today : null,
    officialUrl: "https://www.grants.gov/search-results-detail/" + id,
  });
  expect(grant.description).not.toMatch(/<\/?[a-z][^>]*>/i);
  expect(grant.shortText).toBe(grant.description.slice(0, 200).trimEnd());
});

test("the posted synopsis supersedes a forecast and preserves the deadline instructions", () => {
  expect(convertFederal(fixture(363546), today)).toMatchObject({
    opens: "2026-11-06",
    deadline: { kind: "date", date: "2027-01-08", note: expect.stringContaining("11:59 p.m., ET") },
    sourceUpdated: "2026-11-06",
    fundingTypes: ["cooperative-agreement"],
    amountMin: null,
    amountMax: 1_000_000,
    matching: { required: false },
    contact: { email: "wellwomancare@hrsa.gov", phone: "301-443-7432" },
  });
});

test("uses estimated dates for forecasts and groups synonymous categories", () => {
  expect(convertFederal(fixture(364484), today)).toMatchObject({
    opens: "2027-03-19",
    deadline: { date: "2027-06-01" },
    sourceUpdated: "2026-12-29",
    amountMin: 1_500_000,
    amountMax: 4_000_000,
    categories: ["Business, Housing & Community"],
    matching: { required: true },
    fundingTypes: ["grant"],
    eligibilityNotes: expect.stringContaining("for-profit organizations"),
    description: expect.stringContaining("\n\n"),
  });
});

test.each([356893, 280970, 334551])("treats none, zero and omitted amounts as unknown for %i", id => {
  expect(convertFederal(fixture(id), today)).toMatchObject({ amountMin: null, amountMax: null });
});

test("retains undated instructions and drops a link without a web protocol", () => {
  expect(convertFederal(fixture(280970), today)).toMatchObject({
    deadline: { kind: "not-listed", date: null, note: "see attached instructions" },
    guidelinesUrl: null,
    fundingTypes: ["other"],
  });
  expect(convertFederal(fixture(356893), today).guidelinesUrl)
    .toBe("http://grants.nih.gov/grants/guide/pa-files/PAR-25-144.html");
});

test("rejects missing data instead of falling back to an outdated forecast", () => {
  const data = fixture(363546);
  delete data.synopsis;
  expect(() => convertFederal(data, today)).toThrow();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// Simulate small search pages using only the IDs from the saved detail responses.
function searchResult(ids: number[], oppStatus: string, hitCount = ids.length) {
  const oppHits = ids.map(id => ({ id: String(id), oppStatus }));
  return Response.json({ errorcode: 0, data: { hitCount, oppHits } });
}

vi.mock("node:timers/promises", () => ({ setTimeout: vi.fn().mockResolvedValue(undefined) }));

test("paginates by records received and retries failed requests with increasing delays", async () => {
  const { setTimeout: delay } = await import("node:timers/promises");
  const request = vi.fn()
    .mockRejectedValueOnce(new Error("connection failed"))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(searchResult(posted.slice(0, 2), "posted", posted.length))
    .mockResolvedValueOnce(searchResult(posted.slice(2), "posted", posted.length));
  vi.stubGlobal("fetch", request);
  const result = await federalList("posted");
  expect(result.ids).toEqual(posted.map(String));
  expect(request).toHaveBeenCalledTimes(4);
  expect(vi.mocked(delay).mock.calls).toEqual([[1000], [2000]]);
  expect(request.mock.calls.slice(0, 3).map(call => JSON.parse(call[1].body).startRecordNum))
    .toEqual([0, 0, 0]);
  expect(JSON.parse(request.mock.calls[3][1].body)).toEqual({
    rows: 1000, startRecordNum: 2, oppStatuses: "posted", eligibilities: "22|23|99",
  });
});

test("rejects a truncated list even if another page cannot be retrieved", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(searchResult(posted.slice(0, 2), "posted", posted.length))
    .mockResolvedValueOnce(searchResult([], "posted", posted.length)));
  await expect(federalList("posted")).rejects.toThrow("Incomplete");
});

test("fetches each detail once with no more than four requests in flight", async () => {
  let active = 0;
  let peak = 0;
  const ids: number[] = [];
  vi.stubGlobal("fetch", async (url: string, options: RequestInit) => {
    const body = JSON.parse(String(options.body));
    if (url.endsWith("/search2")) {
      return searchResult(body.oppStatuses === "posted" ? posted : forecasted, body.oppStatuses);
    }
    expect(url).toBe("https://api.grants.gov/v1/api/fetchOpportunity");
    ids.push(body.opportunityId);
    peak = Math.max(peak, ++active);
    await Promise.resolve();
    active--;
    return Response.json({ errorcode: 0, data: fixture(body.opportunityId) });
  });
  const { grants, failures } = await fetchFederal();
  expect(failures).toEqual([]);
  expect(grants).toHaveLength(10);
  expect(ids.sort()).toEqual([...posted, ...forecasted].sort());
  expect(peak).toBeLessThanOrEqual(4);
});
