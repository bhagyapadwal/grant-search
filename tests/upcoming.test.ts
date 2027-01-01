import { expect, test, vi } from "vitest";
import { convertFederal } from "../scripts/ingest/federal";
import { visibleGrant } from "../scripts/ingest/combine";
import { loadGrants } from "../src/lib/grants";
import { searchReturn, upcomingListings } from "../src/lib/search";
import forecast from "./fixtures/federal/364484.json";

const today = "2026-12-30";
const grant = convertFederal(forecast.data, today);

test.each([
  ["2026-12-29", today, null, "may-be-delayed"],
  [today, "2026-12-29", null, null],
  ["2026-07-03", null, null, "may-be-delayed"],
  ["2026-07-02", null, null, null],
  [null, "2027-01-01", null, "expected"],
  [today, null, null, "expected"],
  [null, null, "2025-12-30", "date-not-announced"],
  [null, null, "2025-12-29", null],
  [null, null, null, null],
] as const)("rechecks forecast opening %s, deadline %s, updated %s", (opens, date, sourceUpdated, expected) => {
  const row = { ...grant, opens, sourceUpdated, deadline: { ...grant.deadline, date } };
  const { upcoming, delayed } = upcomingListings([row], today);
  const match = [{ id: grant.id, forecastLabel: expected }];
  expect(upcoming).toMatchObject(expected && expected !== "may-be-delayed" ? match : []);
  expect(delayed).toMatchObject(expected === "may-be-delayed" ? match : []);
});

test("Upcoming agrees with the collector on older data and excludes open grants", () => {
  const { grants } = loadGrants();
  for (const day of [today, "2027-01-01", "2027-06-01", "2028-02-29"]) {
    const expected = grants.map(g => visibleGrant(g, day)).filter(g => g?.status === "upcoming");
    const { upcoming, delayed } = upcomingListings(grants, day);
    const visible = [...upcoming, ...delayed];
    expect(visible.map(g => g.id).sort()).toEqual(expected.map(g => g!.id).sort());
    const dates = expected.map(g => g!.opens ?? "undated").sort();
    expect(upcoming.map(g => g.opens ?? "undated")).toEqual(dates.filter(date => date >= day));
    expect(delayed.map(g => g.opens)).toEqual(dates.filter(date => date < day).reverse());
  }
});

test("opening dates take priority over deadlines, with undated forecasts before missed openings", () => {
  const listing = (opens: string | null, date: string) =>
    ({ ...grant, opens, deadline: { ...grant.deadline, date } });
  const { upcoming, delayed } = upcomingListings([
    listing(null, today), listing("2026-12-28", today), listing("2027-01-01", "2027-01-05"),
    listing("2026-12-29", "2027-01-07"), listing(today, "2027-01-06"),
  ], today);
  expect(upcoming.map(g => g.opens)).toEqual([today, "2027-01-01", null]);
  expect(delayed.map(g => g.opens)).toEqual(["2026-12-29", "2026-12-28"]);
});

test("back links only accept local list pages", () => {
  const site = "https://example.org";
  for (const page of ["upcoming", "saved"]) {
    expect(searchReturn(site + "/" + page, site)).toBe("/" + page + "/");
    expect(searchReturn(site + "/" + page + "/?q=water", site)).toBe("/" + page + "/");
    expect(searchReturn("https://other.example/" + page + "/", site)).toBe("/");
  }
});

// Exercise the two page scripts with the same clock, without a browser or storage.
vi.mock("../src/scripts/save", () => ({ saveButton: () => new TestNode("button") }));

class TestNode {
  constructor(readonly tag: string) {}
  dataset: Record<string, string> = {};
  textContent = "";
  className = "";
  classList = { add: (name: string) => { this.className += " " + name; } };
  children: TestNode[] = [];
  append(...nodes: TestNode[]) { this.children.push(...nodes); }
  prepend(...nodes: TestNode[]) { this.children.unshift(...nodes); }
  replaceChildren(...nodes: TestNode[]) { this.children = nodes; }
}

test("the list and grant page refresh at California midnight without a forecast countdown", async () => {
  const record = { ...grant, opens: "2026-12-31", deadline: { ...grant.deadline, date: "2027-01-01" } };
  const nodes = Object.fromEntries([
    "#forecasts", "#updates", "#warning", "#count", "#forecast", "#status", "#opening-label",
    "#opening-date", "#save", ".back", "h1",
  ].map(selector => [selector, new TestNode(selector)]));
  const list = nodes["#forecasts"];
  list.dataset.grants = JSON.stringify([record]);
  nodes["#forecast"].dataset.opens = record.opens;
  nodes["#status"].dataset.deadline = record.deadline.date;
  nodes["#save"].dataset.id = record.id;
  nodes.h1.textContent = record.title;
  vi.useFakeTimers();
  try {
    vi.setSystemTime("2027-01-01T07:59:00Z");
    vi.stubGlobal("location", { origin: "https://example.org" });
    vi.stubGlobal("window", { setInterval, addEventListener: vi.fn() });
    vi.stubGlobal("document", {
      createElement: (tag: string) => new TestNode(tag),
      querySelector: (selector: string) => nodes[selector],
      querySelectorAll: () => [],
      addEventListener: vi.fn(),
      referrer: "",
    });
    await import("../src/scripts/upcoming");
    await import("../src/scripts/grant");

    function checkSection(title: string, heading: string, value: string, label: string) {
      expect(list.children).toHaveLength(1);
      const [sectionHeading, article] = list.children[0].children;
      expect(sectionHeading).toMatchObject({ tag: "h2", textContent: title });
      const [when, body] = article.children;
      const tags = label === "May be delayed"
        ? [{ tag: "span", className: "not-open", textContent: "Not open yet" }] : [];
      expect(when.children).toMatchObject([
        { tag: "span", textContent: heading }, { tag: "strong", textContent: value }, ...tags,
      ]);
      expect(when.children.some(n => n.className === "urgent")).toBe(false);
      expect(body.children[0].tag).toBe("h3");
      expect(body.children[2].children[0].textContent).toBe(label);
      expect(body.children[3].textContent).toBe("Expected deadline: January 1, 2027");
      expect(nodes["#forecast"].textContent).toBe(label);
      expect(nodes["#opening-label"].textContent).toBe(heading);
      expect(nodes["#opening-date"].textContent).toBe(value);
      expect(nodes["#opening-date"].children).toMatchObject(tags);
    }
    expect(nodes["#count"].textContent).toBe("1 forecast in total.");
    checkSection("Expected openings", "Expected opening", "December 31, 2026", "Expected");
    vi.advanceTimersByTime(60_000);
    expect(nodes["#count"].textContent).toBe("1 forecast in total. 1 may be delayed.");
    checkSection("Expected opening date has passed", "Was expected to open",
      "December 31, 2026", "May be delayed");
    vi.setSystemTime("2027-01-02T07:59:00Z");
    vi.advanceTimersByTime(60_000);
    expect(list.children).toEqual([]);
    expect(nodes["#count"].textContent).toBe("No upcoming listings right now.");
    expect(nodes["#status"].textContent).toBe("This grant's expected deadline has passed, and we never saw it open.");
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
