import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { californiaToday } from "../../src/lib/dates.ts";
import type { Grant } from "../../src/lib/schema.ts";
import { convertFederal } from "./federal.ts";

const response = z.object({ errorcode: z.literal(0), data: z.unknown() });
const page = z.object({
  hitCount: z.int().nonnegative(),
  oppHits: z.array(z.object({
    id: z.string().regex(/^\d+$/),
    oppStatus: z.enum(["posted", "forecasted"]),
  })),
});
type Status = z.infer<typeof page>["oppHits"][number]["oppStatus"];

async function post(endpoint: "search2" | "fetchOpportunity", body: object): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await fetch("https://api.grants.gov/v1/api/" + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
        redirect: "error",
      });
      if (!result.ok) throw new Error("Grants.gov HTTP " + result.status);
      return response.parse(await result.json()).data;
    } catch (error) {
      if (attempt >= 2) throw error;
      await delay(1000 * 2 ** attempt);
    }
  }
}

export async function federalList(status: Status) {
  const ids = new Set<string>();
  let hitCount: number | undefined;
  do {
    const result = page.parse(await post("search2", {
      rows: 1000, startRecordNum: ids.size, oppStatuses: status, eligibilities: "22|23|99",
    }));
    hitCount ??= result.hitCount;
    if (result.hitCount !== hitCount || (!result.oppHits.length && ids.size < hitCount)) {
      throw new Error("Incomplete or changing " + status + " list");
    }
    for (const hit of result.oppHits) {
      if (hit.oppStatus !== status || ids.has(hit.id)) {
        throw new Error("Unexpected or duplicate " + status + " ID " + hit.id);
      }
      ids.add(hit.id);
    }
  } while (ids.size < hitCount);
  if (ids.size !== hitCount) throw new Error("Too many " + status + " records");
  return { status, hitCount, ids: [...ids] };
}

export async function fetchFederal() {
  const today = californiaToday();
  const lists = [await federalList("posted"), await federalList("forecasted")];
  const jobs = lists.flatMap(({ status, ids }) => ids.map(id => ({ id, status })));
  if (new Set(jobs.map(job => job.id)).size !== jobs.length) {
    throw new Error("A federal ID appeared in both lists");
  }

  // The workers share one iterator, so retries also occupy one of the four slots.
  const queue = jobs.values();
  const grants: Grant[] = [];
  const failures: string[] = [];
  async function worker() {
    for (const { id, status } of queue) {
      try {
        const data = await post("fetchOpportunity", { opportunityId: Number(id) });
        const grant = convertFederal(data, today);
        if (grant.id !== "fed-" + id || grant.status !== (status === "posted" ? "open" : "upcoming")) {
          throw new Error("Details did not match search result");
        }
        grants.push(grant);
      } catch (error) {
        failures.push(id);
        console.error("Grants.gov " + id, error instanceof Error ? error.message : error);
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return { lists, grants, failures };
}
