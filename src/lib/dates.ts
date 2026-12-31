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
