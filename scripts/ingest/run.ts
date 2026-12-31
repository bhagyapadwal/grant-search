import { randomInt } from "node:crypto";
import type { Grant } from "../../src/lib/schema.ts";
import { fetchCalifornia } from "./ca-portal.ts";
import { fetchFederal } from "./grants-gov.ts";
import { combine } from "./combine.ts";
import { readState, writeState } from "./store.ts";

function printSample(grants: Grant[]) {
  const pool = [...grants];
  console.log("Random sample for owner review");
  for (let i = 0; i < 5 && pool.length; i++) {
    const [grant] = pool.splice(randomInt(pool.length), 1);
    const { number, title, agency, status, fundingTypes, opens, deadline, amountMin, amountMax, officialUrl } = grant;
    console.log(JSON.stringify({
      number, title, agency, status, fundingTypes, opens, deadline, amountMin, amountMax, officialUrl,
      matching: grant.matching,
    }));
  }
}

const options = process.argv.slice(2);
if (options.some(arg => arg !== "--dry-run" && arg !== "--force")) {
  throw new Error("Expected --dry-run or --force");
}
const dry = options.includes("--dry-run");
const force = options.includes("--force");
const previous = readState("data");
const now = new Date();

function failure(error: unknown) {
  return error instanceof Error ? error : new Error(String(error));
}

const [california, federal] = await Promise.all([
  fetchCalifornia().catch(failure),
  fetchFederal().catch(failure),
]);
const result = combine(previous, { california, federal }, now, force);
for (const error of result.errors) console.error(error);
if (result.errors.length) process.exitCode = 1;

if (!(california instanceof Error)) {
  console.log("California", { listed: california.listed, tableSize: california.tableSize, failed: california.failures.length });
}
if (!(federal instanceof Error)) {
  for (const { status, hitCount, ids } of federal.lists) {
    console.log(status, { hitCount, listed: ids.length });
  }
  console.log("Federal detail failures", federal.failures.length);
}
const { grants, secondaryListings } = result.current;
console.log(dry ? "Dry run" : "Ingest", {
  open: grants.filter(g => g.status === "open").length,
  upcoming: grants.filter(g => g.status === "upcoming").length,
  crossListed: secondaryListings.length,
  archived: result.archive.length,
});
if (dry) {
  for (const source of ["california", "federal"]) {
    printSample(grants.filter(g => g.source === source));
  }
} else {
  writeState("data", result);
}
