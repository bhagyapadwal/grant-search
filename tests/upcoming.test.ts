import { expect, test } from "vitest";
import { convertFederal } from "../scripts/ingest/federal";
import { visibleGrant } from "../scripts/ingest/combine";
import { loadGrants } from "../src/lib/grants";
import { searchReturn, upcomingListings } from "../src/lib/search";
import forecast from "./fixtures/federal/364484.json";

const today = "2026-12-30";
const grant = convertFederal(forecast.data, today);

test.each([
  ["2026-12-29", today, null, "may-be-delayed"],
  [today, "2026-12-29", null, null],
  ["2026-07-03", null, null, "may-be-delayed"],
  ["2026-07-02", null, null, null],
  [null, "2027-01-01", null, "expected"],
  [today, null, null, "expected"],
  [null, null, "2025-12-30", "date-not-announced"],
  [null, null, "2025-12-29", null],
  [null, null, null, null],
] as const)("rechecks forecast opening %s, deadline %s, updated %s", (opens, date, sourceUpdated, expected) => {
  const row = { ...grant, opens, sourceUpdated, deadline: { ...grant.deadline, date } };
  const results = upcomingListings([row], today);
  if (expected) expect(results).toMatchObject([{ id: grant.id, forecastLabel: expected }]);
  else expect(results).toEqual([]);
});

test("Upcoming agrees with the collector on older data and excludes open grants", () => {
  const { grants } = loadGrants();
  for (const day of [today, "2027-01-01", "2027-06-01", "2028-02-29"]) {
    const expected = grants.map(g => visibleGrant(g, day)).filter(g => g?.status === "upcoming");
    const visible = upcomingListings(grants, day);
    expect(visible.map(g => g.id).sort()).toEqual(expected.map(g => g!.id).sort());
    const dates = visible.map(g => g.deadline.date ?? "undated");
    expect(dates).toEqual([...dates].sort());
  }
});

test("back links only accept local list pages", () => {
  const site = "https://example.org";
  for (const page of ["upcoming", "saved"]) {
    expect(searchReturn(site + "/" + page, site)).toBe("/" + page + "/");
    expect(searchReturn(site + "/" + page + "/?q=water", site)).toBe("/" + page + "/");
    expect(searchReturn("https://other.example/" + page + "/", site)).toBe("/");
  }
});
