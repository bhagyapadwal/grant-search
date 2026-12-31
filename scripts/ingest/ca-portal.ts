import { z } from "zod";
import { californiaToday } from "../../src/lib/dates.ts";
import type { Grant } from "../../src/lib/schema.ts";
import { convertCalifornia } from "./california.ts";

const table = '"111c8c88-21f6-453c-ae2c-b4785a0624f5"';
const listings = `SELECT * FROM ${table}
WHERE "ApplicantType" ILIKE '%business%' AND LOWER("Status") IN ('active', 'forecasted')`;
const response = z.object({
  success: z.literal(true),
  result: z.object({ records: z.array(z.unknown()) }),
});
const total = z.tuple([z.object({ count: z.int().nonnegative() })]);

async function query(sql: string) {
  const url = new URL("https://data.ca.gov/api/3/action/datastore_search_sql");
  url.searchParams.set("sql", sql);
  const result = await fetch(url, { signal: AbortSignal.timeout(30_000), redirect: "error" });
  if (!result.ok) throw new Error("California Grants Portal HTTP " + result.status);
  return response.parse(await result.json()).result.records;
}

export async function fetchCalifornia() {
  const today = californiaToday();
  const records = await query(listings);
  const [{ count: tableSize }] = total.parse(await query(`SELECT COUNT(*) FROM ${table}`));
  const grants: Grant[] = [];
  const failures: number[] = [];
  for (const [index, record] of records.entries()) {
    try {
      grants.push(convertCalifornia(record, today));
    } catch (error) {
      failures.push(index);
      console.error("California record at index " + index, error instanceof Error ? error.message : error);
    }
  }
  return { tableSize, listed: records.length, grants, failures };
}
