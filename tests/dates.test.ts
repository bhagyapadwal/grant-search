import { expect, test } from "vitest";
import { californiaToday, hasDeadlinePassed } from "../src/lib/dates";

test.each([
  ["2026-12-31", "2027-01-01T07:59:59.999Z", "2027-01-01T08:00:00Z"],
  ["2026-06-30", "2026-07-01T06:59:59.999Z", "2026-07-01T07:00:00Z"],
])("a deadline of %s stays open until midnight in California", (deadline, before, midnight) => {
  const lastMoment = new Date(before);
  expect(lastMoment.toISOString().slice(0, 10)).not.toBe(deadline);
  expect(californiaToday(lastMoment)).toBe(deadline);
  expect(hasDeadlinePassed(deadline, lastMoment)).toBe(false);
  expect(hasDeadlinePassed(deadline, new Date(midnight))).toBe(true);
});

test("future and undated deadlines have not passed", () => {
  const now = new Date("2026-12-31T12:00:00Z");
  expect(hasDeadlinePassed("2027-01-01", now)).toBe(false);
  expect(hasDeadlinePassed(null, now)).toBe(false);
});
