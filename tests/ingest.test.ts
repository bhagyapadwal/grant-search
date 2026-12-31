import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { convertCalifornia } from "../scripts/ingest/california";
import { combine, visibleGrant } from "../scripts/ingest/combine";
import { convertFederal } from "../scripts/ingest/federal";
import type { Fetches } from "../scripts/ingest/safety";
import { emptyState, readState, writeState, type State } from "../scripts/ingest/store";
import { daysAgo, yearAgo } from "../src/lib/dates";
import type { Grant } from "../src/lib/schema";
import business from "./fixtures/california/business.json";
import synopsis from "./fixtures/federal/363546.json";
import forecast from "./fixtures/federal/364484.json";

const today = "2026-12-30";
const now = new Date("2026-12-31T03:00:00Z"); // Still Dec 30 in California
const tomorrow = new Date("2026-12-31T09:00:00Z");
const ca = business.result.records.map(record => convertCalifornia(record, today));
const open = convertFederal(synopsis.data, today);
const upcoming = convertFederal(forecast.data, today);

// Vary dates, source membership and failures on saved grant records.
function feeds(federal = [open, upcoming], california = ca, failures: string[] = []): Fetches {
  const posted = federal.filter(g => g.status === "open").map(g => g.id.slice(4)).concat(failures);
  const forecasted = federal.filter(g => g.status === "upcoming").map(g => g.id.slice(4));
  return {
    california: { grants: california, tableSize: 2071, listed: california.length, failures: [] },
    federal: {
      grants: federal, failures,
      lists: [
        { status: "posted", ids: posted, hitCount: posted.length },
        { status: "forecasted", ids: forecasted, hitCount: forecasted.length },
      ],
    },
  };
}

const initial = combine(emptyState(), feeds(), now);
const past = "2026-12-29";
const future = "2027-01-01";

test.each([
  [future, past, today, null],
  [future, "2027-06-01", today, "expected"],
  [past, future, today, "may-be-delayed"],
  ["2026-07-03", null, today, "may-be-delayed"],
  ["2026-07-02", null, today, null],
  [future, null, today, "expected"],
  [null, future, today, "expected"],
  [null, null, "2025-12-30", "date-not-announced"],
  [null, null, "2025-12-29", null],
  [null, null, null, null],
  [today, null, today, "expected"],
  [past, today, today, "may-be-delayed"],
] as const)("forecast opening %s, deadline %s, updated %s yields %s", (opens, due, sourceUpdated, expected) => {
  const deadline: Grant["deadline"] = { kind: due ? "date" : "not-listed", date: due, note: null };
  const result = visibleGrant({ ...upcoming, opens, deadline, sourceUpdated }, today);
  if (expected === null) expect(result).toBeNull();
  else expect(result?.forecastLabel).toBe(expected);
});

test("uses calendar days across leap years and daylight saving changes", () => {
  expect(yearAgo("2024-02-29")).toBe("2023-02-28");
  expect(daysAgo("2024-03-11", 11)).toBe("2024-02-29");
});

test("preserves vague dates without manufacturing an opening day", () => {
  const vague = { ...upcoming, opens: null, opensNote: "Late 2027" };
  expect(visibleGrant(vague, today)).toMatchObject({
    opens: null, opensNote: "Late 2027", forecastLabel: "expected",
  });
});

test("a forecast opening keeps firstSeen and sets firstSeenOpen once", () => {
  const opened: Grant = { ...upcoming, status: "open", firstSeenOpen: "2026-12-31" };
  const inputs = feeds([open, opened]);
  const next = combine(initial, inputs, tomorrow);
  const later = combine(next, inputs, new Date("2027-01-02T16:00:00Z"));
  expect(later.current.grants.find(g => g.id === opened.id)).toMatchObject({
    firstSeen: today, firstSeenOpen: "2026-12-31", forecastLabel: null,
  });
  expect(later.archive).toEqual([]);
});

test("archives closed and removed records and restores original dates on return", () => {
  const ending = { ...open, deadline: { ...open.deadline, date: today } };
  const start = combine(emptyState(), feeds([ending, upcoming]), now);
  expect(start.current.grants).toContainEqual(ending);
  const next = combine(start, feeds([ending]), tomorrow);
  expect(next.archive).toMatchObject([
    { id: ending.id, deadline: today, reason: "closed", archivedOn: "2026-12-31" },
    { id: upcoming.id, reason: "removed", firstSeenOpen: null },
  ]);
  const returned = combine(next, feeds(), new Date("2027-01-01T12:00:00Z"));
  expect(returned.archive).toEqual([]);
  expect(returned.current.grants.find(g => g.id === open.id)).toEqual(open);
  expect(returned.current.grants.find(g => g.id === upcoming.id)?.firstSeen).toBe(today);
});

test("archives only previously visible forecasts and expires the archive after 180 days", () => {
  const stale = { ...upcoming, opens: "2026-07-03", deadline: { ...upcoming.deadline, kind: "not-listed" as const, date: null } };
  const input = feeds([stale], [ca[1]]);
  const start = combine(emptyState(), input, now);
  expect(combine(emptyState(), input, tomorrow).archive).toEqual([]);
  const next = combine(start, input, tomorrow);
  expect(next.archive).toMatchObject([{ id: stale.id, reason: "removed" }]);
  expect(combine(next, input, new Date("2027-06-28T16:00:00Z")).archive).toEqual(next.archive);
  expect(combine(next, input, new Date("2027-06-29T16:00:00Z")).archive).toEqual([]);
});

test("merges only matching cross-source numbers, retains links and survives an outage", () => {
  const same = { ...ca[1], number: open.number };
  const different = { ...ca[2], title: upcoming.title, number: null };
  const input = feeds([open, { ...upcoming, number: null }], [same, different]);
  const start = combine(emptyState(), input, now);
  expect(start.current.grants).toHaveLength(3);
  expect(start.current.grants.find(g => g.id === same.id)).toMatchObject({
    officialUrl: same.officialUrl, alsoListedAt: { source: "federal", url: open.officialUrl },
  });
  const outage = combine(start, { ...input, federal: new Error("offline") }, tomorrow);
  expect(outage.current.grants).toEqual(start.current.grants);
  expect(outage.archive).toEqual([]);
  const separate = combine(outage, feeds([open, upcoming], [ca[1], different]), tomorrow);
  expect(separate.current.grants).toHaveLength(4);
  expect(separate.current.grants.find(g => g.id === open.id)).toEqual(open);
  expect(separate.current.grants.every(g => g.alsoListedAt === null)).toBe(true);
});

test.each(["federal", "california"] as const)("%s failure retains its data and updates the healthy source", source => {
  const other = source === "federal" ? "california" : "federal";
  const input = { ...feeds(), [source]: new Error("request failed") };
  const result = combine(initial, input, new Date("2029-01-01T12:00:00Z"));
  expect(result.errors).toHaveLength(1);
  expect(result.current.sources[source]).toEqual(initial.current.sources[source]);
  expect(result.current.sources[other].lastUpdated).toBe("2029-01-01T12:00:00.000Z");
  expect(result.current.grants.filter(g => g.source === source))
    .toEqual(initial.current.grants.filter(g => g.source === source));
  expect(result.archive.filter(g => g.source === source)).toEqual([]);
});

test("force permits a real federal drop, but cannot bypass an incomplete list", () => {
  const fewer = feeds([]);
  const blocked = combine(initial, fewer, tomorrow);
  expect(blocked.errors).toHaveLength(1);
  expect(blocked.current.sources.federal).toEqual(initial.current.sources.federal);
  expect(blocked.archive).toEqual([]);
  expect(combine(initial, fewer, tomorrow, true).archive).toHaveLength(2);
  expect(combine(initial, feeds([open]), tomorrow).errors).toEqual([]); // exactly 50%
  if (fewer.federal instanceof Error) throw fewer.federal;
  fewer.federal.lists[0].hitCount = 1;
  const truncated = combine(initial, fewer, tomorrow, true);
  expect(truncated.errors).toHaveLength(1);
  expect(truncated.archive).toEqual([]);
});

test("failed details retain old versions, skip new IDs and still save good changes", () => {
  const changed = { ...upcoming, title: upcoming.title + " (updated)" };
  const result = combine(initial, feeds([changed], ca, [String(synopsis.data.id), "356893"]), tomorrow);
  expect(result.errors).toHaveLength(1);
  expect(result.current.sources.federal).toEqual(initial.current.sources.federal);
  expect(result.current.grants).toContainEqual(open);
  expect(result.current.grants.find(g => g.id === changed.id)?.title).toBe(changed.title);
  expect(result.current.grants.some(g => g.id === "fed-356893")).toBe(false);
  expect(result.archive).toEqual([]);
});

test("a complete California table with a sharp business drop is accepted with a warning", () => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const result = combine(initial, feeds(undefined, ca.slice(0, 2)), tomorrow);
    expect(result.errors).toEqual([]);
    expect(warning).toHaveBeenCalledOnce();
    expect(result.current.sources.california.count).toBe(2);
    expect(result.archive).toHaveLength(8);
  } finally {
    warning.mockRestore();
  }
});

test("blocks a California table drop over 10% or no business listings", () => {
  const input = feeds();
  if (input.california instanceof Error) throw input.california;
  const previous = structuredClone(initial);
  previous.current.sources.california.tableSize = 2000;
  input.california.tableSize = 1800;
  expect(combine(previous, input, tomorrow).errors).toEqual([]);
  input.california.tableSize = 1799;
  for (const invalid of [input, feeds(undefined, [])]) {
    const result = combine(previous, invalid, tomorrow);
    expect(result.errors).toHaveLength(1);
    expect(result.current.sources.california).toEqual(previous.current.sources.california);
    expect(result.archive).toEqual([]);
  }
  expect(combine(previous, input, tomorrow, true).current.sources.california.tableSize).toBe(1799);
});

test("an invalid portal response cannot displace the last good records", () => {
  const input = feeds();
  if (input.california instanceof Error) throw input.california;
  input.california.failures.push(0);
  input.california.grants = ca.slice(1);
  const result = combine(initial, input, tomorrow, true);
  expect(result.errors).toHaveLength(1);
  expect(result.current.grants).toEqual(initial.current.grants);
  expect(result.archive).toEqual([]);
});

test("repeated writes in a different input order only change fetch times", () => {
  mkdirSync(".tmp", { recursive: true });
  const directory = mkdtempSync(join(".tmp", "ingest-test-"));
  try {
    const first = combine(readState(directory), feeds(), now);
    writeState(directory, first);
    const second = combine(readState(directory), feeds([upcoming, open], ca.toReversed()), tomorrow);
    writeState(directory, second);
    const saved = readState(directory);
    expect(saved.current.sources.federal.lastUpdated).toBe(tomorrow.toISOString());
    expect(saved.current.sources.california.lastUpdated).toBe(tomorrow.toISOString());
    for (const source of ["federal", "california"] as const) {
      saved.current.sources[source].lastUpdated = first.current.sources[source].lastUpdated;
    }
    expect(saved).toEqual({ current: first.current, archive: first.archive });
    const file = join(directory, "grants.json");
    const before = readFileSync(file, "utf8");
    const broken: State = structuredClone(saved);
    broken.current.grants[0].title = "";
    expect(() => writeState(directory, broken)).toThrow();
    expect(readFileSync(file, "utf8")).toBe(before);
    writeFileSync(join(directory, "archive.json"), "{");
    expect(() => readState(directory)).toThrow();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("exactly 5% failed details keeps the failed record and advances the source time", () => {
  // Model a 20-ID search with one failure by varying only the IDs on a saved fixture.
  const valid = Array.from({ length: 19 }, (_, index) => ({
    ...open, id: "fed-" + index, officialUrl: "https://www.grants.gov/search-results-detail/" + index,
  }));
  const before = combine(emptyState(), feeds([...valid, open]), now);
  const oneFailed = combine(before, feeds(valid, ca, [String(synopsis.data.id)]), tomorrow);
  expect(oneFailed.errors).toEqual([]);
  expect(oneFailed.current.sources.federal).toEqual({ count: 20, lastUpdated: tomorrow.toISOString() });
  expect(oneFailed.current.grants).toContainEqual(open);
  const twoFailed = combine(before, feeds(valid.slice(1), ca, ["0", String(synopsis.data.id)]), tomorrow);
  expect(twoFailed.errors).toHaveLength(1);
  expect(twoFailed.current.sources.federal).toEqual(before.current.sources.federal);
  expect(twoFailed.current.grants).toEqual(before.current.grants);
});

test("a duplicate portal ID cannot silently replace a different listing", () => {
  const result = combine(initial, feeds(undefined, [ca[0], ca[0]]), tomorrow);
  expect(result.errors).toHaveLength(1);
  expect(result.archive).toEqual([]);
  expect(result.current.sources.california).toEqual(initial.current.sources.california);
});

test("cross-listing favors an open record over a forecast and preserves the earliest sighting", () => {
  const before = combine(emptyState(), feeds([upcoming], ca.filter(g => g.id !== ca[1].id)), now);
  const same = { ...ca[1], number: upcoming.number };
  const next = combine(before, feeds([upcoming], [ca[0], same, ...ca.slice(2)]), tomorrow);
  expect(next.current.grants.find(g => g.id === same.id)).toMatchObject({
    firstSeen: today, firstSeenOpen: "2026-12-31", status: "open",
    alsoListedAt: { source: "federal", url: upcoming.officialUrl },
  });
  expect(next.current.grants.some(g => g.id === upcoming.id)).toBe(false);
  expect(next.archive).toEqual([]);
});
