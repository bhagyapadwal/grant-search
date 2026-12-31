import { expect, test, vi } from "vitest";
import { convertCalifornia } from "../scripts/ingest/california";
import { convertFederal } from "../scripts/ingest/federal";
import * as store from "../scripts/ingest/store";
import { grantPages, loadGrants } from "../src/lib/grants";
import { GET as getList } from "../src/pages/grant-list.json";
import { GET as getSearch } from "../src/pages/grant-search.json";
import business from "./fixtures/california/business.json";
import synopsis from "./fixtures/federal/363546.json";
import forecast from "./fixtures/federal/364484.json";

test("loads the published records, archive and last successful fetch times", () => {
  const { current, archive } = store.readState("data");
  expect(loadGrants()).toEqual({
    grants: current.grants,
    archive,
    lastUpdated: {
      california: current.sources.california.lastUpdated,
      federal: current.sources.federal.lastUpdated,
    },
  });
});

test("the compact list keeps card and filter fields without full descriptions or contacts", async () => {
  const { grants, lastUpdated } = loadGrants();
  const list = await getList().json();
  expect(list.lastUpdated).toEqual(lastUpdated);
  expect(list.grants).toEqual(grants.map(({
    description, contact, eligibilityNotes, guidelinesUrl, geography, officialUrl, matching, ...summary
  }) => ({ ...summary, matching: { required: matching.required } })));
});

test("search text includes all four fields by ID, with no placeholder for a missing number", async () => {
  const { grants } = loadGrants();
  const text = await getSearch().json();
  expect(Object.keys(text)).toEqual(grants.map(grant => grant.id));
  for (const { id, title, agency, number, description } of grants) {
    expect(text[id]).toBe(`${title}\n${agency}\n${number ?? ""}\n${description}`);
  }
});

test("neither endpoint includes archived records or duplicate copies of cross-listings", async () => {
  // Model a cross-listing and a removed forecast using the saved source fixtures.
  const day = "2026-12-30";
  const ca = convertCalifornia(business.result.records[0], day);
  const fed = convertFederal(synopsis.data, day);
  const { id, source, title, agency, officialUrl, firstSeen, firstSeenOpen, deadline } =
    convertFederal(forecast.data, day);
  const state = store.emptyState();
  state.archive.push({
    id, source, title, agency, officialUrl, firstSeen, firstSeenOpen,
    deadline: deadline.date, reason: "removed", archivedOn: day,
  });
  const alsoListedAt = { source: fed.source, url: fed.officialUrl };
  state.current.grants.push({ ...ca, number: fed.number, alsoListedAt });
  state.current.secondaryListings.push(fed);

  const reader = vi.spyOn(store, "readState").mockReturnValue(state);
  try {
    expect(loadGrants().archive).toEqual(state.archive);
    expect(grantPages()).toMatchObject([
      { params: { id: ca.id }, props: { record: { officialUrl: ca.officialUrl, alsoListedAt } } },
      { params: { id }, props: { record: state.archive[0] } },
    ]);
    expect((await getList().json()).grants).toMatchObject([{ id: ca.id, alsoListedAt }]);
    expect(Object.keys(await getSearch().json())).toEqual([ca.id]);
  } finally {
    reader.mockRestore();
  }
});
