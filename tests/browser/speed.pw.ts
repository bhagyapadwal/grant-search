import { expect, test } from "@playwright/test";
import { loadGrants } from "../../src/lib/grants";

const { grants } = loadGrants();
const grant = grants.find(g => g.status === "open")!;
for (const [name, path, ready] of [
  ["Search", "/", "article"],
  ["Grant", "/grants/" + grant.id + "/", "#save button"],
  ["Upcoming", "/upcoming/", "article"],
  ["Saved", "/saved/", "#count"],
  ["About", "/about/", ".about"],
  ["404", "/missing-page/", ".empty"],
]) {
  test("slow connection on " + name, async ({ page }, info) => {
    const session = await page.context().newCDPSession(page);
    await session.send("Network.enable");
    await session.send("Network.setCacheDisabled", { cacheDisabled: true });
    await session.send("Network.emulateNetworkConditions", {
      offline: false, latency: 400, downloadThroughput: 400_000 / 8, uploadThroughput: 200_000 / 8,
    });

    await page.goto(path);
    if (name === "Search") {
      await expect(page.getByRole("status")).toHaveText("Loading listings…");
      await expect(page.getByRole("status")).toBeInViewport();
    }
    await page.waitForFunction(selector => {
      const element = document.querySelector(selector);
      return element && !element.textContent?.startsWith("Loading");
    }, ready);
    const metrics = await page.evaluate(() => {
      const resources = ["navigation", "resource"].flatMap(type =>
        performance.getEntriesByType(type) as PerformanceResourceTiming[]);
      return {
        readyMs: Math.round(performance.now()),
        encodedBytes: resources.reduce((total, resource) => total + resource.encodedBodySize, 0),
        keywordFileLoaded: resources.some(r => r.name.endsWith("/grant-search.json")),
      };
    });
    console.log(info.project.name, name, metrics);
    expect(metrics.keywordFileLoaded).toBe(false);

    if (name === "Search") {
      await page.getByRole("searchbox").focus();
      const start = await page.evaluate(() => performance.now());
      await page.keyboard.type("water");
      await expect(page.getByRole("status")).toHaveText("Searching…");
      await expect(page.getByRole("status")).toBeInViewport();
      await page.waitForFunction(() => document.querySelector("#count")!.textContent!.includes("matching"));
      console.log(info.project.name, "first keyword including debounce", await page.evaluate(s => ({
        readyMs: Math.round(performance.now() - s),
        encodedBytes: (performance.getEntriesByName(location.origin + "/grant-search.json")[0] as PerformanceResourceTiming).encodedBodySize,
      }), start));
    }
  });
}
