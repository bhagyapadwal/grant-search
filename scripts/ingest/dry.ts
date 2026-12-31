import { randomInt } from "node:crypto";
import type { Grant } from "../../src/lib/schema.ts";
import { fetchCalifornia } from "./ca-portal.ts";
import { fetchFederal } from "./grants-gov.ts";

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

const california = await fetchCalifornia();
console.log("California", {
  tableSize: california.tableSize,
  listed: california.listed,
  converted: california.grants.length,
  failed: california.failures.length,
});
if (california.failures.length) process.exitCode = 1;
else printSample(california.grants);

const { lists, grants, failures } = await fetchFederal();
for (const { status, hitCount, ids } of lists) {
  const expected = status === "posted" ? "open" : "upcoming";
  const count = grants.filter(grant => grant.status === expected).length;
  console.log(status, { hitCount, listed: ids.length, converted: count });
  if (count !== hitCount) process.exitCode = 1;
}
console.log("Federal records before forecast filtering", grants.length, "failed", failures.length);

if (!failures.length) printSample(grants);
