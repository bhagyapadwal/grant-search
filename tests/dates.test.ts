import { expect, test } from "vitest";
import { calendarLabels, californiaToday, daysUntil, deadlineNote, hasDeadlinePassed, sourceUpdate } from "../src/lib/dates";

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

test("search labels retain the stored day and day counts ignore daylight saving", () => {
  expect(calendarLabels("2027-01-01")).toEqual({
    short: "Jan 1", month: "January 2027", full: "January 1, 2027",
  });
  expect(daysUntil("2027-01-01", "2026-12-31")).toBe(1);
  expect(daysUntil("2026-03-09", "2026-03-07")).toBe(2);
  expect(daysUntil("2026-11-02", "2026-10-31")).toBe(2);
});

test("last updates use California days and warn only after day three or if missing", () => {
  const updated = "2026-12-31T05:45:37.701Z";
  expect(sourceUpdate(updated, "2027-01-02")).toEqual({ label: "December 30, 2026", stale: false });
  expect(sourceUpdate(updated, "2027-01-03").stale).toBe(true);
  expect(sourceUpdate(null, "2027-01-03").stale).toBe(true);
});

test("deadline notes show a plain closing time and keep any other wording", () => {
  const time = (value: string) => deadlineNote(`2027-01-05 ${value}`);
  expect(time("16:00:00")).toBe("The listing gives a closing time of 4:00 p.m.");
  expect(time("11:59:00")).toBe("The listing gives a closing time of 11:59 a.m.");
  expect(time("12:30:00")).toBe("The listing gives a closing time of 12:30 p.m.");
  expect(time("00:00:00")).toBeNull();
  expect(deadlineNote("Late 2027")).toBe("Late 2027");
  expect(deadlineNote("Ongoing")).toBeNull();
  expect(deadlineNote(null)).toBeNull();
});
