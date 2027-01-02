import { californiaToday } from "../src/lib/dates.ts";

// The daily job runs this before installing packages, so import nothing from npm.
// Read the live site, not data/grants.json, so a failed deployment is tried again too.
export async function updatedToday(request: typeof fetch, now = new Date()): Promise<boolean> {
  try {
    const response = await request("https://cabusinessgrants.pages.dev/grant-list.json", {
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) return false;
    const { lastUpdated } = await response.json();
    return [lastUpdated.california, lastUpdated.federal]
      .every(time => californiaToday(new Date(time)) === californiaToday(now));
  } catch {
    // If the site can't be read, an extra update is safer than a missed one.
    return false;
  }
}

if (import.meta.main) console.log("done=" + await updatedToday(fetch));
