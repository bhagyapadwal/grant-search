import type { Grant } from "../../src/lib/schema.ts";
import type { fetchCalifornia } from "./ca-portal.ts";
import type { fetchFederal } from "./grants-gov.ts";
import type { Snapshot } from "./store.ts";

export type Fetches = {
  california: Awaited<ReturnType<typeof fetchCalifornia>> | Error;
  federal: Awaited<ReturnType<typeof fetchFederal>> | Error;
};

export function checkSources(previous: Snapshot, inputs: Fetches, timestamp: string, force: boolean) {
  const sources = { ...previous.sources };
  const { federal, california } = inputs;
  const fresh: Grant[] = [];
  const retained: Grant[] = [];
  const prior = [...previous.grants, ...previous.secondaryListings];
  const errors: string[] = [];

  function keep(source: Grant["source"], reason: string) {
    errors.push(source + ": keeping previous data. " + reason);
    retained.push(...prior.filter(grant => grant.source === source));
  }

  if (federal instanceof Error) {
    keep("federal", federal.message);
  } else {
    const { grants, failures, lists } = federal;
    const count = lists.reduce((sum, list) => sum + list.hitCount, 0);
    if (lists.some(list => list.ids.length !== list.hitCount) || count !== grants.length + failures.length) {
      keep("federal", "Incomplete search results");
    } else if (!force && count * 2 < sources.federal.count) {
      keep("federal", "Listing count dropped by more than 50%");
    } else {
      fresh.push(...grants);
      const missing = new Set(failures.map(id => "fed-" + id));
      retained.push(...prior.filter(grant => missing.has(grant.id)));
      if (failures.length * 20 > count) {
        errors.push("Federal detail failures exceeded 5% (" + failures.length + "/" + count + ")");
      } else {
        sources.federal = { count, lastUpdated: timestamp };
      }
    }
  }

  if (california instanceof Error) {
    keep("california", california.message);
  } else {
    const { tableSize, listed, grants, failures } = california;
    const old = sources.california;
    const distinctIds = new Set(grants.map(grant => grant.id));
    if (failures.length || listed !== grants.length || tableSize < listed || distinctIds.size !== listed) {
      keep("california", "Invalid or incomplete portal results");
    } else if (!force && tableSize * 10 < old.tableSize * 9) {
      keep("california", "Table size dropped by more than 10%");
    } else if (!force && !listed) {
      keep("california", "No business listings returned");
    } else {
      if (listed * 2 < old.count) {
        console.warn("California business listings dropped from", old.count, "to", listed);
      }
      fresh.push(...grants);
      sources.california = { count: listed, tableSize, lastUpdated: timestamp };
    }
  }
  return { sources, fresh, retained, errors };
}
