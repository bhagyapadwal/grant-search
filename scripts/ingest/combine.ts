import { californiaToday, daysAgo, earliest, isBefore, yearAgo } from "../../src/lib/dates.ts";
import type { ArchivedGrant, Grant } from "../../src/lib/schema.ts";
import { checkSources, type Fetches } from "./safety.ts";
import type { State } from "./store.ts";

function expired(deadline: string | null, today: string) {
  return deadline !== null && isBefore(deadline, today);
}

export function visibleGrant(grant: Grant, today: string): Grant | null {
  const { opens, deadline, sourceUpdated } = grant;
  if (expired(deadline.date, today)) return null;
  if (grant.status === "open") return grant;

  if (opens && isBefore(opens, today)) {
    if (!deadline.date && isBefore(opens, daysAgo(today, 180))) return null;
    return { ...grant, forecastLabel: "may-be-delayed" };
  }
  if (opens || deadline.date) return { ...grant, forecastLabel: "expected" };
  if (!sourceUpdated || isBefore(sourceUpdated, yearAgo(today))) return null;
  return { ...grant, forecastLabel: "date-not-announced" };
}

function byId(a: { id: string }, b: { id: string }) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function mergeListings(records: Grant[], published: Set<string>) {
  const grants = new Map<string, Grant>();
  const secondaryListings: Grant[] = [];
  const california = new Map<string, Grant>();
  // IDs sort California before federal. Pair only across sources, never by title.
  for (const record of records.sort(byId)) {
    const grant = { ...record, alsoListedAt: null };
    const { number } = grant;
    const match = number && grant.source === "federal" ? california.get(number) : undefined;
    if (!number || !match) {
      grants.set(grant.id, grant);
      if (number && grant.source === "california") california.set(number, grant);
      continue;
    }

    california.delete(number);
    const preferFederal = grant.status !== match.status
      ? grant.status === "open"
      : published.has(grant.id) && !published.has(match.id);
    const [primary, other] = preferFederal ? [grant, match] : [match, grant];
    grants.delete(match.id);
    const firstSeen = earliest(primary.firstSeen, other.firstSeen);
    const firstSeenOpen = primary.firstSeenOpen && other.firstSeenOpen
      ? earliest(primary.firstSeenOpen, other.firstSeenOpen)
      : primary.firstSeenOpen;
    grants.set(primary.id, {
      ...primary, firstSeen, firstSeenOpen,
      alsoListedAt: { source: other.source, url: other.officialUrl },
    });
    secondaryListings.push({
      ...other, firstSeen, firstSeenOpen: other.status === "open" ? firstSeenOpen : null,
    });
  }
  return { grants: [...grants.values()].sort(byId), secondaryListings: secondaryListings.sort(byId) };
}

export function combine(previous: State, inputs: Fetches, now: Date, force = false) {
  const today = californiaToday(now);
  const { sources, fresh, retained, errors } = checkSources(previous.current, inputs, now.toISOString(), force);
  const cutoff = daysAgo(today, 180);
  const archive = new Map(previous.archive.filter(g => isBefore(cutoff, g.archivedOn)).map(g => [g.id, g]));
  const history = new Map<string, Grant | ArchivedGrant>(archive);
  for (const grant of [...previous.current.grants, ...previous.current.secondaryListings]) {
    history.set(grant.id, grant);
  }

  // A failed source or individual detail keeps its previous version, even if now expired.
  const visible = new Map(retained.map(g => [g.id, g]));
  const incoming = new Map(fresh.map(g => [g.id, g]));
  for (const grant of fresh) {
    const current = visibleGrant(grant, today);
    if (!current) continue;
    const old = history.get(grant.id);
    visible.set(grant.id, {
      ...current,
      firstSeen: old?.firstSeen ?? today,
      firstSeenOpen: current.status === "open" ? old?.firstSeenOpen ?? today : null,
    });
    archive.delete(grant.id);
  }

  // Never create archive pages for stale forecasts that were never published.
  for (const old of previous.current.grants) {
    if (visible.has(old.id)) continue;
    const latest = incoming.get(old.id) ?? old;
    const deadline = latest.deadline.date;
    const { id, source, title, agency, officialUrl, firstSeen, firstSeenOpen } = old;
    archive.set(id, {
      id, source, title, agency, officialUrl, deadline, firstSeen, firstSeenOpen,
      reason: expired(deadline, today) ? "closed" : "removed",
      archivedOn: today,
    });
  }

  const published = new Set(previous.current.grants.map(g => g.id));
  const current = { sources, ...mergeListings([...visible.values()], published) };
  return { current, archive: [...archive.values()].sort(byId), errors };
}
