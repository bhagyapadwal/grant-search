import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, test } from "vitest";
import About from "../src/pages/about.astro";
import { californiaToday, sourceDates } from "../src/lib/dates";
import { loadGrants } from "../src/lib/grants";

test("About identifies both sources, shows their freshness and explains browser storage", async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(About);
  const { updates, warning } = sourceDates(loadGrants().lastUpdated, californiaToday());
  expect(html).toContain('href="/about/" aria-current="page"');
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).toContain('href="https://www.grants.ca.gov/"');
  expect(html).toContain('href="https://www.grants.gov/"');
  expect(html).toContain(updates);
  if (warning) expect(html).toContain(warning);
  else expect(html).toMatch(/id="warning"[^>]+hidden/);
  expect(html).toContain("browser stores its ID, title and deadline");
  expect(html).toContain("Search words and filters appear in the");
  expect(html.replace(/\s+/g, " ")).toContain("Our host, Cloudflare, receives your IP address and the page addresses you open, including any search words and filters in them.");
  expect(html).toContain("No government agency runs it.");
});
