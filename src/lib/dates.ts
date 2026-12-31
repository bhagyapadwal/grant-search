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
  return Temporal.PlainDate.from(today).subtract({ years: 1 }).toString();
}

export function earliest(a: string, b: string): string {
  return isBefore(a, b) ? a : b;
}
