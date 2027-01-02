import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { loadGrants } from "../../src/lib/grants";
import { federalEligibility } from "../../src/lib/search";
import { californiaToday, forecastLabel, isBefore } from "../../src/lib/dates";

// Use the built snapshot's real listings. Advance only the browser clock to exercise closure.
const { grants } = loadGrants();
const today = californiaToday();
const dated = grants.find(g => g.status === "open" && g.deadline.date && !isBefore(g.deadline.date, today))!;
const delayed = grants.find(g => g.status === "upcoming" &&
  forecastLabel(g.opens, g.deadline.date, g.sourceUpdated, today) === "may-be-delayed")!;
const grantPath = (id: string) => "/grants/" + id + "/";

async function audit(page: Page, state: string) {
  // Keep the section boundary in view for the overdue shot. Upcoming captures the entire list.
  await page.screenshot({ path: test.info().outputPath(state + ".png"), fullPage: state !== "overdue" });
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), state).toBe(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const result = await new AxeBuilder({ page }).analyze();
  const findings = result.violations.map(v => ({
    rule: v.id, impact: v.impact, examples: v.nodes.slice(0, 3).map(n => [n.target, n.failureSummary]),
  }));
  if (findings.length) console.log(state, JSON.stringify(findings));
  expect.soft(findings.filter(v => v.impact === "critical" || v.impact === "serious" ||
    v.rule === "color-contrast"), state).toEqual([]);
}

// Never click, call focus(), or use Playwright's form helpers to move through the journey.
async function tabTo(page: Page, target: Locator, reverse = false) {
  await expect(target).toBeVisible();
  for (let i = 0; i < 60; i++) {
    if (await target.evaluate(el => document.activeElement === el)) {
      await expect(target).toHaveCSS("outline-style", "solid");
      return;
    }
    await page.keyboard.press(reverse ? "Shift+Tab" : "Tab");
  }
  throw new Error("Could not reach " + target + " with the keyboard");
}

test("keyboard search, filters, both sources, sorting, saving and returning", async ({ page }, info) => {
  await page.goto("/");
  const key = (name: string) => page.keyboard.press(name);
  async function openFilters() {
    if (info.project.name !== "phone") return;
    const toggle = page.getByRole("button", { name: "Filters", exact: true });
    await tabTo(page, toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await key("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }
  const keyword = page.getByRole("searchbox", { name: "Search title, agency, number or description" });
  const ca = page.getByRole("tab", { name: /^California/ });
  const fed = page.getByRole("tab", { name: /^Federal/ });
  const results = page.getByRole("tabpanel");
  await expect(results.getByRole("article").first()).toBeVisible();
  await audit(page, "search");
  await tabTo(page, page.getByRole("link", { name: "Skip to main content" }));
  await key("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await tabTo(page, keyword);
  await page.keyboard.type("water");
  await expect(page.getByRole("status")).toContainText("matching California");
  await openFilters();
  const category = page.getByRole("checkbox", { name: "Environment & Water" });
  await tabTo(page, category);
  await key("Space");
  await expect(category).toBeChecked();
  await expect(results.getByRole("article").first()).toBeVisible();
  await audit(page, "filters");
  await tabTo(page, ca);
  await key("ArrowRight");
  await expect(fed).toBeFocused();
  await expect(fed).toHaveAttribute("aria-selected", "true");
  await expect(results).toHaveAccessibleName(/^Federal/);
  await expect(results.getByRole("article").first()).toBeVisible();
  await audit(page, "federal");
  await key("ArrowLeft");
  await expect(ca).toBeFocused();
  const sort = page.getByRole("combobox", { name: "Sort by" });
  await tabTo(page, sort);
  await key("ArrowDown");
  await key("Enter");
  await expect(sort).toHaveValue("newest");
  const first = results.getByRole("article").first();
  const title = first.getByRole("heading").getByRole("link");
  await tabTo(page, title);
  const name = (await title.innerText()).trim();
  const search = page.url();
  await audit(page, "sorted");
  await key("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  const back = page.getByRole("link", { name: "Back to search results" });
  await tabTo(page, back);
  const official = page.getByRole("link", { name: "View official listing" });
  await tabTo(page, official);
  await expect(official).toHaveAttribute("href", /^https?:\/\//);
  const save = page.getByRole("button", { name: "Save " + name, exact: true });
  await tabTo(page, save);
  await key("Space");
  await expect(page.getByRole("button", { pressed: true })).toHaveAccessibleName("Saved " + name);
  await audit(page, "grant");
  await tabTo(page, back, true);
  await key("Enter");
  await expect(page).toHaveURL(search);
  await expect(keyword).toHaveValue("water");
  await openFilters();
  await expect(category).toBeChecked();
  await expect(first.getByRole("button", { pressed: true })).toBeVisible();
  await tabTo(page, page.getByRole("link", { name: "Saved", exact: true }), info.project.name === "phone");
  await key("Enter");
  const remove = page.getByRole("button", { name: "Remove " + name + " from Saved" });
  await tabTo(page, remove);
  await audit(page, "saved");
  await key("Enter");
  await expect(page.getByRole("status")).toBeFocused();
  await expect(page.getByRole("status")).toContainText("No saved grants");
  await audit(page, "empty-saved");
});

test("pagination, disclosures, no results and keyboard reset", async ({ page }) => {
  await page.goto("/?tab=federal");
  const more = page.getByRole("button", { name: /^Show more/ });
  const summary = page.locator('[role=tabpanel]:visible article summary').first();
  await tabTo(page, page.getByRole("link", { name: "Skip to results" }));
  await page.keyboard.press("Enter");
  await expect(page.locator("#results")).toBeFocused();
  await tabTo(page, summary);
  await expect(summary).toHaveAccessibleName(/^Eligibility.* for .+/);
  await page.keyboard.press("Enter");
  await expect(summary.locator("..")).toHaveJSProperty("open", true);
  await expect(summary.locator("..").locator("p").first()).toHaveText(federalEligibility);
  await audit(page, "eligibility");
  await tabTo(page, more);
  const rows = page.getByRole("article");
  const start = await rows.count();
  await page.keyboard.press("Enter");
  await expect(rows.nth(start).getByRole("heading").getByRole("link")).toBeFocused();
  await page.goto("/");
  const field = page.getByRole("searchbox");
  await tabTo(page, field);
  await page.keyboard.type("zzzzzzzzzzzzzzzzzz");
  await expect(page.getByText("No California listings match")).toBeVisible();
  const clear = page.getByRole("button", { name: "Clear filters" });
  await tabTo(page, clear);
  await audit(page, "no-results");
  await page.keyboard.press("Enter");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("");
  await expect(rows.first()).toBeVisible();
});

test("upcoming, missed opening and closed grant", async ({ page }) => {
  await page.goto("/upcoming/");
  await expect(page.getByRole("article").first()).toBeVisible();
  await audit(page, "upcoming");
  const first = page.getByRole("article").first();
  await tabTo(page, first.getByRole("link").first());
  await page.keyboard.press("Enter");
  await expect(page.locator("#forecast")).toBeVisible();
  await audit(page, "forecast");
  await page.goto("/upcoming/");
  await page.getByRole("heading", { name: "Expected opening date has passed" }).scrollIntoViewIfNeeded();
  await audit(page, "overdue");
  await page.goto(grantPath(delayed.id));
  await expect(page.getByText("Not open yet")).toBeVisible();
  await tabTo(page, page.getByRole("link", { name: "View official listing" }));
  await audit(page, "delayed-grant");
  await page.clock.setFixedTime(new Date(dated.deadline.date + "T12:00:00Z").getTime() + 86_400_000);
  await page.goto(grantPath(dated.id));
  await expect(page.locator("#status")).toContainText("This grant closed on");
  await tabTo(page, page.getByRole("link", { name: "View official listing" }));
  await audit(page, "closed");
});

test("longest open and forecast titles and a mix of saved statuses", async ({ page }) => {
  const byLength = [...grants].sort((a, b) => b.title.length - a.title.length);
  const open = byLength.find(g => g.status === "open")!;
  const forecast = byLength.find(g => g.status === "upcoming")!;
  const loan = grants.find(g => g.fundingTypes.includes("loan"))!;
  const selection = new Set([open, forecast, loan, dated, delayed]);
  for (const grant of selection) {
    await page.goto(grantPath(grant.id));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(grant.title);
    const save = page.getByRole("button", { pressed: false });
    await tabTo(page, save);
    await page.keyboard.press("Space");
    await expect(page.getByRole("button", { pressed: true })).toBeVisible();
    if (grant === open || grant === forecast) await audit(page, "long-" + grant.status);
  }
  await page.clock.setFixedTime(new Date(dated.deadline.date + "T12:00:00Z").getTime() + 86_400_000);
  await page.goto("/saved/");
  await expect(page.getByRole("article")).toHaveCount(selection.size);
  for (const status of ["Open", "Closed", "May be delayed"]) {
    await expect(page.getByText(status, { exact: true }).first()).toBeVisible();
  }
  await audit(page, "mixed-saved");
});

test("About, funding terms and missing page", async ({ page }) => {
  await page.goto("/not-a-page/");
  await tabTo(page, page.getByRole("link", { name: "Search grants and loans" }));
  await audit(page, "404");
  await tabTo(page, page.getByRole("link", { name: "About" }), true);
  await page.keyboard.press("Enter");
  await expect(page.locator("nav [aria-current]")).toHaveText("About");
  await audit(page, "about");
  await tabTo(page, page.locator("footer summary"));
  await page.keyboard.press("Space");
  await expect(page.getByText("Reimbursement", { exact: true })).toBeVisible();
  await audit(page, "terms");
});

for (const file of ["grant-list", "grant-search"]) {
  test("failed load of " + file, async ({ page }) => {
    await page.route("**/" + file + ".json", route => route.abort());
    await page.goto("/?q=water");
    await expect(page.getByRole("status")).toContainText("Could not load");
    await expect(page.getByRole("tablist")).not.toContainText("…");
    await tabTo(page, page.getByRole("searchbox"));
    await audit(page, file + "-failure");
    if (file === "grant-search") {
      await tabTo(page, page.getByRole("button", { name: "Clear filters" }));
      await page.keyboard.press("Enter");
      await expect(page.getByRole("article").first()).toBeVisible();
    }
  });
}

test("the security policy blocks injected scripts and nothing the pages need", async ({ page }) => {
  const blocked: string[] = [];
  await page.exposeFunction("reportBlocked", (rule: string) => blocked.push(rule));
  await page.addInitScript(() => document.addEventListener("securitypolicyviolation", event =>
    (window as unknown as { reportBlocked(rule: string): void }).reportBlocked(
      event.effectiveDirective + " " + event.blockedURI + " " + location.pathname)));
  for (const path of ["/?q=water", "/upcoming/", "/saved/", "/about/", grantPath(dated.id), "/missing/"]) {
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect(response!.headers()["content-security-policy"], path).toContain("default-src 'self'");
  }
  expect(blocked).toEqual([]);
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "document.title = 'injected'";
    document.body.append(script);
  });
  await expect.poll(() => blocked).toEqual(["script-src-elem inline /missing/"]);
  await expect(page).not.toHaveTitle("injected");
});
