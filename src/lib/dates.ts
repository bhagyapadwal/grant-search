const californiaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
});

export function californiaToday(now = new Date()): string {
  return californiaDate.format(now);
}

// Validated YYYY-MM-DD strings sort in calendar order, without a time zone conversion.
export function isBefore(day: string, otherDay: string): boolean {
  return day < otherDay;
}

export function hasDeadlinePassed(deadline: string | null, now = new Date()): boolean {
  return deadline !== null && isBefore(deadline, californiaToday(now));
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Grants.gov supplies calendar dates with a time suffix and update timestamps
// with an English month. Keep the source day in both cases.
export function federalDate(value: string | null): string | null {
  if (!value) return null;
  const iso = /^(\d{4}-\d{2}-\d{2})(?:-\d{2}-\d{2}-\d{2})?$/.exec(value);
  if (iso) return iso[1];
  const named = /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})\b/.exec(value);
  if (!named) return null;
  const month = months.indexOf(named[1]) + 1;
  if (!month) return null;
  return `${named[3]}-${String(month).padStart(2, "0")}-${named[2].padStart(2, "0")}`;
}

// The portal uses a space for opening/deadline times and T for LastUpdated.
// Keep calendar dates as written, without interpreting times as UTC.
export function portalDate(value: string | null): string | null {
  return value?.match(/^(\d{4}-\d{2}-\d{2})(?:[ T]\d{2}:\d{2}:\d{2})?$/)?.[1] ?? null;
}

// Calendar arithmetic only. Comparisons still use the original YYYY-MM-DD strings.
export function daysAgo(today: string, days: number): string {
  return Temporal.PlainDate.from(today).subtract({ days }).toString();
}

export function yearAgo(today: string): string {
  // Keep this usable in browsers without Temporal. Feb 29 always follows a non-leap year.
  const year = Number(today.slice(0, 4)) - 1;
  return year + (today.endsWith("-02-29") ? "-02-28" : today.slice(4));
}

export function earliest(a: string, b: string): string {
  return isBefore(a, b) ? a : b;
}

// Subtract calendar days, independently of the visitor's time zone and DST.
// Use the numeric parts only. Never parse a deadline as a timestamp.
function dayNumber(day: string): number {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date) / 86_400_000;
}

export function daysUntil(day: string, today: string): number {
  return dayNumber(day) - dayNumber(today);
}

export function compareDays(a: string, b: string): number {
  return a === b ? 0 : isBefore(a, b) ? -1 : 1;
}

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function calendarLabels(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return {
    short: `${months[month - 1]} ${date}`,
    month: `${monthNames[month - 1]} ${year}`,
    full: `${monthNames[month - 1]} ${date}, ${year}`,
  };
}

export function sourceUpdate(timestamp: string | null, today: string) {
  if (!timestamp) return { label: "Update date not listed", stale: true };
  const updated = californiaToday(new Date(timestamp));
  return { label: calendarLabels(updated).full, stale: daysUntil(today, updated) > 3 };
}

export function deadlineTiming(date: string, today: string) {
  const days = daysUntil(date, today);
  const relative = days === 0 ? "Closes today" : days === 1 ? "Tomorrow" : `In ${days} days`;
  return { closed: isBefore(date, today), relative: days < 0 ? "" : relative, urgent: days >= 0 && days <= 7 };
}

// California supplies its closing time as a timestamp. Midnight means no time was given.
export function deadlineNote(note: string | null): string | null {
  const time = note && /^\d{4}-\d{2}-\d{2}[ T](\d{2}):(\d{2})(?::\d{2})?$/.exec(note);
  if (!time) return note?.toLowerCase() === "ongoing" ? null : note;
  const hour = Number(time[1]);
  if (hour === 0 && time[2] === "00") return null;
  return `The listing gives a closing time of ${hour % 12 || 12}:${time[2]} ${hour < 12 ? "a.m." : "p.m."}`;
}

export const forecastNames = {
  expected: "Expected",
  "may-be-delayed": "May be delayed",
  "date-not-announced": "Date not announced",
};

export function forecastOpening(opens: string | null, note: string | null, label: keyof typeof forecastNames | null) {
  const date = opens ? calendarLabels(opens).full : note || "Not announced";
  return label === "may-be-delayed"
    ? { heading: "Was expected to open", value: date, tag: "Not open yet" }
    : { heading: "Expected opening", value: date, tag: null };
}

export function closedMessage(date: string | null, neverOpened: boolean) {
  if (neverOpened) return "This grant's expected deadline has passed, and we never saw it open.";
  return date ? `This grant closed on ${calendarLabels(date).full}.` : "This grant closed.";
}

// The collector and the browser must hide the same forecasts on the same day.
export function forecastLabel(opens: string | null, deadline: string | null, updated: string | null, today: string) {
  if (deadline && isBefore(deadline, today)) return null;
  if (opens && isBefore(opens, today)) {
    return !deadline && daysUntil(today, opens) > 180 ? null : "may-be-delayed";
  }
  if (opens || deadline) return "expected";
  return updated && !isBefore(updated, yearAgo(today)) ? "date-not-announced" : null;
}

export function sourceDates(lastUpdated: Record<"california" | "federal", string | null>, today: string) {
  const ca = sourceUpdate(lastUpdated.california, today);
  const us = sourceUpdate(lastUpdated.federal, today);
  const names = [ca.stale && "California", us.stale && "Federal"].filter(Boolean);
  return {
    updates: `Last updated — California Grants Portal: ${ca.label}. Grants.gov: ${us.label}.`,
    warning: names.length ? names.join(" and ") + " listings may be out of date. Check the official page." : "",
  };
}

// Saved dates come from editable browser storage.
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return new Date(dayNumber(value) * 86_400_000).toISOString().slice(0, 10) === value;
}
