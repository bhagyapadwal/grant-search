import { existsSync, linkSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { archivedGrantSchema, grantSchema } from "../../src/lib/schema.ts";

const metadata = z.strictObject({
  lastUpdated: z.iso.datetime().nullable(),
  count: z.int().nonnegative(),
});

const snapshot = z.strictObject({
  sources: z.strictObject({
    california: metadata.extend({ tableSize: z.int().nonnegative() }),
    federal: metadata,
  }),
  grants: z.array(grantSchema),
  // Only the second side of cross-listed grants. Needed to recover either source independently.
  secondaryListings: z.array(grantSchema),
});
const archive = z.array(archivedGrantSchema);

export type Snapshot = z.infer<typeof snapshot>;
export type State = { current: Snapshot; archive: z.infer<typeof archive> };

export function emptyState(): State {
  return {
    current: {
      sources: {
        california: { lastUpdated: null, count: 0, tableSize: 0 },
        federal: { lastUpdated: null, count: 0 },
      },
      grants: [],
      secondaryListings: [],
    },
    archive: [],
  };
}

function validate(current: unknown, history: unknown): State {
  const state = { current: snapshot.parse(current), archive: archive.parse(history) };
  const ids = new Set<string>();
  for (const { id } of [...state.current.grants, ...state.current.secondaryListings, ...state.archive]) {
    if (ids.has(id)) throw new Error("Duplicate grant ID " + id);
    ids.add(id);
  }
  return state;
}

export function readState(directory: string): State {
  const current = join(directory, "grants.json");
  const history = join(directory, "archive.json");
  if (!existsSync(current) && !existsSync(history)) return emptyState();
  return validate(JSON.parse(readFileSync(current, "utf8")), JSON.parse(readFileSync(history, "utf8")));
}

export function writeState(directory: string, state: State) {
  const checked = validate(state.current, state.archive);
  const current = join(directory, "grants.json");
  const history = join(directory, "archive.json");
  const staging = mkdtempSync(join(directory, ".ingest-"));
  const backup = join(staging, "previous");
  try {
    // Finish both writes before replacing either file. Roll back if the second rename fails.
    const next = join(staging, "grants.json");
    const nextArchive = join(staging, "archive.json");
    writeFileSync(next, JSON.stringify(checked.current, null, 2) + "\n");
    writeFileSync(nextArchive, JSON.stringify(checked.archive, null, 2) + "\n");
    if (existsSync(current)) linkSync(current, backup);
    renameSync(next, current);
    try {
      renameSync(nextArchive, history);
    } catch (error) {
      if (existsSync(backup)) renameSync(backup, current);
      else rmSync(current);
      throw error;
    }
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}
