import { afterEach, expect, test, vi } from "vitest";
import { convertFederal } from "../scripts/ingest/federal";
import { changeSaved, prefix, readBookmark, readSaved, savedDirectory, savedListing } from "../src/lib/saved";
import { californiaToday } from "../src/lib/dates";
import forecast from "./fixtures/federal/364484.json";

const today = "2026-12-31";
const grant = convertFederal(forecast.data, today);
const { id, title } = grant;
const bookmark = { id, title, deadline: grant.deadline.date };

function storage(entries = new Map<string, string>()) {
  const store = {
    get length() { return entries.size; },
    key: (index: number) => [...entries.keys()][index] ?? null,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
    removeItem: (key: string) => entries.delete(key),
  };
  vi.stubGlobal("localStorage", store);
  return store;
}

afterEach(() => vi.unstubAllGlobals());

test("only ID, title and deadline are stored, recoverable from storage alone and removable", () => {
  const entries = new Map<string, string>();
  storage(entries);
  changeSaved({ ...grant, ...bookmark }, true);
  changeSaved(bookmark, true);
  expect([...entries.values()].map(value => JSON.parse(value))).toEqual([bookmark]);
  storage(new Map(entries));
  expect(readSaved()).toEqual({ bookmarks: [bookmark], damaged: false });
  changeSaved(bookmark, false);
  expect(readBookmark(id)).toBeNull();
});

test("invalid JSON, IDs and dates cannot hide a valid entry or prevent removal", () => {
  const entries = new Map([
    ["other", "unrelated"],
    [prefix + "ca-1848", "{"],
    [prefix + "../", JSON.stringify({ ...bookmark, id: "../" })],
    [prefix + "ca-193827", JSON.stringify({ ...bookmark, id: "ca-193827", deadline: "2027-02-29" })],
  ]);
  storage(entries);
  const text = { ...bookmark, title: "<script>alert(1)</script>", deadline: null };
  changeSaved(text, true);
  expect(readSaved()).toEqual({ bookmarks: [text], damaged: true });
  changeSaved(text, false);
  expect(readSaved().bookmarks).toEqual([]);
  expect(entries.get("other")).toBe("unrelated");
});

test("missing storage, quota failures, ignored writes and failed removals report failure", () => {
  vi.stubGlobal("localStorage", undefined);
  expect(readSaved).toThrow();
  expect(() => changeSaved(bookmark, true)).toThrow();
  const store = storage();
  vi.spyOn(store, "setItem").mockImplementationOnce(() => { throw new Error("quota"); })
    .mockImplementationOnce(() => new Map());
  expect(() => changeSaved(bookmark, true)).toThrow("quota");
  expect(() => changeSaved(bookmark, true)).toThrow();
  expect(readBookmark(id)).toBeNull();
  changeSaved(bookmark, true);
  vi.spyOn(store, "removeItem").mockReturnValueOnce(false);
  expect(() => changeSaved(bookmark, false)).toThrow();
  expect(readBookmark(id)).toEqual(bookmark);
});

test.each(["closed", "removed"] as const)("an archived %s record keeps its reason and link", reason => {
  const row = { ...bookmark, reason, deadline: "2026-12-30", firstSeenOpen: "2026-12-29" };
  const directory = savedDirectory(JSON.stringify([row]), 1);
  expect(savedListing(bookmark, directory, today)).toMatchObject({
    status: reason === "closed" ? "Closed" : "No longer listed",
    deadline: row.deadline, href: `/grants/${id}/`,
  });
});

test("a saved forecast that never opened has the same expired status before and after archiving", () => {
  const current = { ...grant, opens: "2026-10-30", deadline: { ...grant.deadline, date: today } };
  const directory = savedDirectory(JSON.stringify([current]), 1);
  expect(savedListing(bookmark, directory, today).status).toBe("May be delayed");
  const archived = { ...bookmark, deadline: today, reason: "closed", firstSeenOpen: null };
  for (const pages of [directory, savedDirectory(JSON.stringify([archived]), 1)]) {
    expect(savedListing(bookmark, pages, "2027-01-01")).toMatchObject({
      status: "Expected deadline passed", deadline: today, href: `/grants/${id}/`,
    });
  }
  const removed = savedDirectory(JSON.stringify([{ ...archived, reason: "removed" }]), 1);
  expect(savedListing(bookmark, removed, "2027-01-01").status).toBe("No longer listed");
});

test("an incomplete archive entry cannot imply the grant never opened", () => {
  const directory = savedDirectory(JSON.stringify([{ ...bookmark, reason: "closed" }]), 1);
  expect(savedListing(bookmark, directory, today).status).toBe("Status unavailable");
});

test("a missing page after archive expiry keeps the saved text without a link", () => {
  const directory = savedDirectory(JSON.stringify([grant]), 1);
  const old = { ...bookmark, id: "fed-359142", deadline: "2026-01-01" };
  expect(savedListing(old, directory, today)).toEqual({ ...old, status: "No longer listed", href: null });
});

test.each(["", "[]", "{}", "[{}]", JSON.stringify([grant]), JSON.stringify([grant, grant])])(
  "an unreadable or incomplete page index cannot imply removal (%#)", json => {
    const directory = savedDirectory(json, 2);
    expect(savedListing(bookmark, directory, today)).toEqual({ ...bookmark, status: "Status unavailable", href: null });
  },
);

test("a partial record does not turn an unknown forecast into a removed listing", () => {
  const directory = savedDirectory(JSON.stringify([{ ...grant, sourceUpdated: undefined }]), 1);
  expect(savedListing(bookmark, directory, today).status).toBe("Status unavailable");
});

test("a saved forecast uses the new listing when open and closes at California midnight", () => {
  const upcoming = savedDirectory(JSON.stringify([grant]), 1);
  expect(savedListing(bookmark, upcoming, today).status).toBe("Expected");
  const open = { ...grant, status: "open", title: title + " (updated)", deadline: { ...grant.deadline, date: "2027-06-10" } };
  const directory = savedDirectory(JSON.stringify([open]), 1);
  const before = californiaToday(new Date("2027-06-11T06:59:59Z"));
  const after = californiaToday(new Date("2027-06-11T07:00:00Z"));
  expect(savedListing(bookmark, directory, before)).toMatchObject({
    status: "Open", title: open.title, deadline: open.deadline.date,
  });
  expect(savedListing(bookmark, directory, after).status).toBe("Closed");
});
