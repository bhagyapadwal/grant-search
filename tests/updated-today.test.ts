import { expect, test } from "vitest";
import { updatedToday } from "../scripts/updated-today";

const now = new Date("2027-01-03T00:23:00Z"); // Still Jan 2 in California
const morning = "2027-01-02T13:25:00.000Z";
const live = (california: unknown, federal: unknown) =>
  async () => Response.json({ lastUpdated: { california, federal }, grants: [] });

test("stops once both sources were updated today in California", async () => {
  expect(await updatedToday(live(morning, morning), now)).toBe(true);
});

test("an update from yesterday evening does not count, even on the same UTC day", async () => {
  const evening = "2027-01-02T00:23:08.824Z"; // Jan 1 in California
  expect(await updatedToday(live(evening, evening), new Date(morning))).toBe(false);
});

test.each([
  ["California", "2027-01-01T13:25:00.000Z", morning],
  ["Grants.gov", morning, "2027-01-01T13:25:00.000Z"],
])("tries again when only %s is out of date", async (_source, california, federal) => {
  expect(await updatedToday(live(california, federal), now)).toBe(false);
});

test.each([
  ["a source was never updated", live(null, morning)],
  ["a source is missing", live(undefined, morning)],
  ["a time is unreadable", live("soon", morning)],
  ["the update times are missing", async () => Response.json({ grants: [] })],
  ["the site returns an error", async () => Response.json({ lastUpdated: { california: morning, federal: morning } }, { status: 500 })],
  ["the reply is not JSON", async () => new Response("<html>")],
  ["the site cannot be reached", async () => { throw new TypeError("fetch failed"); }],
])("runs the update when %s", async (_reason, request) => {
  expect(await updatedToday(request, now)).toBe(false);
});
