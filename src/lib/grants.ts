import { existsSync } from "node:fs";
import { readState } from "../../scripts/ingest/store.ts";
import type { Grant } from "./schema.ts";

// Build-time only. Reuse the job's validation, but never publish its recovery copies.
export function loadGrants() {
  // The job can start without a snapshot. The website needs one to build.
  if (!existsSync("data/grants.json")) throw new Error("Missing data/grants.json");
  const { current: { sources, grants }, archive } = readState("data");
  const lastUpdated = {
    california: sources.california.lastUpdated,
    federal: sources.federal.lastUpdated,
  };
  return { grants, archive, lastUpdated };
}

export function grantPages() {
  const { grants, archive, lastUpdated } = loadGrants();
  return [...grants, ...archive].map(record => ({
    params: { id: record.id }, props: { record, lastUpdated },
  }));
}

export function compactGrant(grant: Grant) {
  const {
    id, source, alsoListedAt, status, title, agency, number, fundingTypes, categories,
    shortText, amountMin, amountMax, matching, opens, opensNote, deadline, forecastLabel,
    firstSeen, firstSeenOpen, sourceUpdated,
  } = grant;
  return {
    id, source, alsoListedAt, status, title, agency, number, fundingTypes, categories,
    shortText, amountMin, amountMax, matching: { required: matching.required },
    opens, opensNote, deadline, forecastLabel, firstSeen, firstSeenOpen, sourceUpdated,
  };
}

export function compactList() {
  const { grants, lastUpdated } = loadGrants();
  // Only open rows need eligibility disclosures on the search page.
  const listingInfo = Object.fromEntries(grants.filter(g => g.status === "open").map(
    ({ id, eligibilityNotes, geography }) => [id, { eligibilityNotes, geography }],
  ));
  return { lastUpdated, grants: grants.map(compactGrant), listingInfo };
}

export function searchText() {
  const { grants } = loadGrants();
  return Object.fromEntries(grants.map(({ id, title, agency, number, description }) => [
    id, [title, agency, number, description].join("\n"),
  ]));
}
