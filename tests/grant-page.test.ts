import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { convertCalifornia } from "../scripts/ingest/california";
import { convertFederal } from "../scripts/ingest/federal";
import type { ArchivedGrant, Grant } from "../src/lib/schema";
import { federalEligibility } from "../src/lib/search";
import GrantPage from "../src/pages/grants/[id].astro";
import business from "./fixtures/california/business.json";
import synopsis from "./fixtures/federal/363546.json";
import forecast from "./fixtures/federal/364484.json";

const day = "2026-12-31";
const ca = convertCalifornia(business.result.records[0], day);
const fed = convertFederal(synopsis.data, day);
const upcoming = convertFederal(forecast.data, day);
const lastUpdated = { california: "2026-12-31T12:00:00Z", federal: "2026-12-31T12:00:00Z" };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2027-01-01T07:59:59Z");
});
afterEach(() => vi.useRealTimers());

async function render(record: Grant | ArchivedGrant) {
  const container = await AstroContainer.create();
  return container.renderToString(GrantPage, { props: { record, lastUpdated } });
}

test("cross-listed pages show both official links, full text and escaped source notes", async () => {
  const html = await render({
    ...fed, alsoListedAt: { source: ca.source, url: ca.officialUrl },
    eligibilityNotes: '<script>alert("test")</script>', geography: ca.geography,
    matching: { required: true, note: "25%\nTest matching note" },
    deadline: { ...fed.deadline, note: "Test deadline note" },
  });
  expect(html).toContain(`href="${fed.officialUrl}"`);
  expect(html).toContain(`href="${ca.officialUrl}"`);
  expect(html).toContain("View official listing");
  expect(html).toContain(fed.description.slice(-65));
  expect(html).toContain("&lt;script");
  expect(html).not.toContain("<script>alert");
  expect(html).toContain("Test matching note");
  expect(html).toContain("Test deadline note");
});

test("only federal notes say the listing is open to businesses or any applicant", async () => {
  const notes = "Other Eligible Applicants: Regional Organizations";
  const html = await render({ ...fed, eligibilityNotes: notes });
  expect(html.indexOf(federalEligibility)).toBeGreaterThan(html.indexOf("Who can apply"));
  expect(html.indexOf(notes)).toBeGreaterThan(html.indexOf(federalEligibility));
  expect(await render({ ...fed, eligibilityNotes: null })).not.toContain(federalEligibility);
  expect(await render({ ...ca, eligibilityNotes: notes })).not.toContain(federalEligibility);
});

test("missing fields have readable alternatives and vague dates keep their wording", async () => {
  const html = await render({
    ...ca, amountMin: null, amountMax: null, contact: { name: null, email: null, phone: null },
    deadline: { date: null, kind: "not-listed", note: "Late 2027" },
    opens: null, opensNote: null, eligibilityNotes: null,
  });
  for (const phrase of ["Amount not listed", "Deadline not listed", "Late 2027", "Not listed",
    "See the official page for contact details.", "The listing has no eligibility notes."]) {
    expect(html).toContain(phrase);
  }
  expect(html).not.toMatch(/\$0\b|>null<|>undefined</);
});

test.each([
  ["2027-01-10", null, "Expected", "January 10, 2027"],
  [null, "2027-02-01", "Expected", "February 1, 2027"],
  ["2026-12-30", null, "May be delayed", "December 30, 2026"],
  [null, null, "Date not announced", "Late 2027"],
] as const)("forecast with opening %s and deadline %s", async (opens, date, label, wording) => {
  const html = await render({
    ...upcoming, opens, opensNote: !opens && !date ? wording : null,
    deadline: { kind: date ? "date" : "not-listed", date, note: null },
  });
  const heading = label === "May be delayed" ? "Was expected to open" : "Expected opening";
  for (const phrase of ["Upcoming", label, heading, "Expected deadline", wording, "Not announced"]) {
    expect(html).toContain(phrase);
  }
  expect(html.includes('<span class="not-open">Not open yet</span>')).toBe(label === "May be delayed");
  expect(html).not.toContain('id="relative"');
});

test.each([
  [day, "Closes today"], ["2027-01-01", "Tomorrow"], ["2027-01-05", "In 5 days"],
])("only open grants count down to %s", async (date, countdown) => {
  const deadline = { ...upcoming.deadline, date };
  const html = await render({ ...upcoming, opens: "2026-10-30", deadline });
  expect(html).toContain("Was expected to open");
  expect(html).toMatch(/<dd id="opening-date">\s*October 30, 2026\s*<span class="not-open">Not open yet<\/span>\s*<\/dd>/);
  expect(html).not.toContain("Expected opening");
  expect(html).not.toContain('id="relative"');
  expect(html).not.toContain(countdown);
  expect(await render({ ...fed, deadline })).toContain(`id="relative" class="urgent">${countdown}</small>`);
});

test("a forecast's expected deadline passes at California midnight and keeps the same message in the archive", async () => {
  const grant = { ...upcoming, opens: "2026-10-30", deadline: { ...upcoming.deadline, date: day } };
  expect(await render(grant)).toContain("Not open yet");
  vi.setSystemTime("2027-01-01T08:00:00Z");
  const { id, title, agency, source, firstSeen, firstSeenOpen, officialUrl } = grant;
  const archived = {
    id, title, agency, source, firstSeen, firstSeenOpen, officialUrl, deadline: day, archivedOn: "2027-01-01",
  };
  for (const html of [await render(grant), await render({ ...archived, reason: "closed" })]) {
    expect(html.replaceAll("&#39;", "'")).toContain("This grant's expected deadline has passed, and we never saw it open.");
    expect(html).not.toMatch(/This grant closed|Not open yet|Who can apply/);
    expect(html).toContain(`href="${officialUrl}"`);
  }
  const removed = await render({ ...archived, reason: "removed" });
  expect(removed).toContain("This grant is no longer listed.");
  expect(removed).not.toContain("we never saw it open");
});

test.each(["closed", "removed"] as const)("a %s archive page gives the reason and a way back", async reason => {
  const { id, title, agency, source, firstSeen, firstSeenOpen, officialUrl } = fed;
  const html = await render({
    id, title, agency, source, firstSeen, firstSeenOpen, officialUrl, reason,
    deadline: "2026-12-30", archivedOn: day,
  });
  expect(html).toContain(reason === "closed" ? "This grant closed on December 30, 2026." : "This grant is no longer listed.");
  expect(html).toContain(`href="${officialUrl}"`);
  expect(html).toContain('href="/" class="back"');
  expect(html).not.toContain("Who can apply");
});

test("a retained listing stays open through the last California minute and then has a short closed page", async () => {
  const grant = { ...fed, deadline: { ...fed.deadline, date: day } };
  expect(await render(grant)).toContain("Closes today");
  vi.setSystemTime("2027-01-01T08:00:00Z");
  const html = await render(grant);
  expect(html).toContain("This grant closed on December 31, 2026.");
  expect(html).toContain(`href="${fed.officialUrl}"`);
  expect(html).not.toContain("Who can apply");
});
