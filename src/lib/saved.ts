import { forecastLabel, forecastNames, isBefore, isCalendarDate } from "./dates";
import type { ArchivedGrant, Grant } from "./schema";

export type Bookmark = { id: string; title: string; deadline: string | null };
export const prefix = "grant-finder:saved:";

// Separate keys let a visitor remove one grant even if another entry is damaged.
export function readBookmark(id: string): Bookmark | null {
  const raw = localStorage.getItem(prefix + id);
  if (raw === null) return null;
  const value = JSON.parse(raw);
  if (!/^(ca|fed)-\d+$/.test(id) || value?.id !== id ||
      typeof value.title !== "string" || !value.title.trim() ||
      !(value.deadline === null || isCalendarDate(value.deadline))) {
    throw new Error("Invalid saved grant");
  }
  return { id, title: value.title, deadline: value.deadline };
}

export function readSaved() {
  const bookmarks: Bookmark[] = [];
  let damaged = false;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const entry = readBookmark(key.slice(prefix.length));
      if (entry) bookmarks.push(entry);
    } catch {
      damaged = true;
    }
  }
  return { bookmarks, damaged };
}

export function changeSaved({ id, title, deadline }: Bookmark, save: boolean) {
  const key = prefix + id;
  const value = save ? JSON.stringify({ id, title, deadline }) : null;
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  if (localStorage.getItem(key) !== value) throw new Error("Storage did not keep the change");
}

type Current = Pick<Grant, "id" | "title" | "status" | "deadline" | "opens" | "sourceUpdated" | "fundingTypes">;
type Archived = Pick<ArchivedGrant, "id" | "title" | "reason" | "deadline" | "firstSeenOpen">;
type RecordSummary = Current | Archived;

function complete(row: RecordSummary) {
  if (!/^(ca|fed)-\d+$/.test(row.id) || typeof row.title !== "string" || !row.title.trim()) return false;
  if ("reason" in row) {
    return (row.reason === "closed" || row.reason === "removed") &&
      (row.firstSeenOpen === null || isCalendarDate(row.firstSeenOpen)) &&
      (row.deadline === null || isCalendarDate(row.deadline));
  }
  return (row.status === "open" || row.status === "upcoming") &&
    (row.deadline?.date === null || isCalendarDate(row.deadline?.date)) &&
    (row.opens === null || isCalendarDate(row.opens)) &&
    (row.sourceUpdated === null || isCalendarDate(row.sourceUpdated)) &&
    Array.isArray(row.fundingTypes);
}

// The Saved page carries its own complete directory of built pages, including the archive.
export function savedDirectory(json: string, count: number) {
  try {
    const rows: RecordSummary[] = JSON.parse(json);
    if (!count || rows.length !== count || !rows.every(complete)) return null;
    const directory = new Map(rows.map(row => [row.id, row]));
    if (directory.size === count) return directory;
  } catch {
    // A damaged or incomplete page gives no evidence that a grant was removed.
  }
  return null;
}

export function savedListing(saved: Bookmark, directory: ReturnType<typeof savedDirectory>, today: string) {
  const row = directory?.get(saved.id);
  const href = row ? `/grants/${row.id}/` : null;
  if (!row) {
    return { ...saved, href, status: directory ? "No longer listed" : "Status unavailable" };
  }
  const { title, id } = row;
  const neverOpened = "reason" in row ? row.firstSeenOpen === null : row.status === "upcoming";
  const closedStatus = neverOpened ? "Expected deadline passed" : "Closed";
  if ("reason" in row) {
    const status = row.reason === "removed" ? "No longer listed" : closedStatus;
    return { id, title, href, deadline: row.deadline, status };
  }
  const deadline = row.deadline.date;
  const label = forecastLabel(row.opens, deadline, row.sourceUpdated, today);
  const status = deadline && isBefore(deadline, today) ? closedStatus
    : row.status === "open" ? "Open"
    : label ? forecastNames[label] : "No longer listed";
  return { id, title, href, deadline, status, current: row };
}
