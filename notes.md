# Project Notes: shared memory for AI agents

**Work only inside this project folder. Do not access anything else on the owner's computer without permission.** The full rule is in `plan.md` under "Stay inside the project folder".

**Do only the one step under "Next step", then stop and report.** The full rule is in `plan.md` under "Stay on task".

Read `plan.md` first, then this file. The rules for keeping it up to date are in `plan.md` under "Working with multiple AI agents". If this file and `plan.md` disagree, stop and ask the owner. Never write secrets here. Keep this file under about 150 lines, and do not repeat what `plan.md` already says.

## Current status

- **Phase:** 1A. Local Git repository on main.
- **Last finished step:** 1A.3, federal fetch and conversion. Owner confirmed the five listings.
- **In progress:** 1A.4, California fetch and conversion. Only the owner check remains.
- **Tests:** `npm run check` passed with 79 tests and a successful static build. The 2026-12-30 dry run converted all 26 California business listings (2,071 rows overall) and 798 federal listings (459 posted, 339 forecasted) with zero failures.

## Next step

**1A.4 owner check.** Await the owner's confirmation of the five California records below. Resolve any discrepancies before marking this step complete.

## Unfinished work

The five California comparisons under “Waiting on owner” are pending. Step 1A.5 has not started.

## How to run

Use Node 26 and npm from the project root. Run this in a subshell to keep temporary files and tool settings here for the session.

```bash
(
mkdir -p .tmp .local-home .cache
export HOME="$PWD/.local-home" TMPDIR="$PWD/.tmp" XDG_CACHE_HOME="$PWD/.cache"
export XDG_CONFIG_HOME="$HOME/config" XDG_DATA_HOME="$HOME/data"
export npm_config_userconfig="$HOME/npmrc" npm_config_globalconfig="$HOME/npm-global"
export PLAYWRIGHT_BROWSERS_PATH=0 ASTRO_TELEMETRY_DISABLED=1
npm ci --offline --no-fund
npm run check
)
```

The offline install was verified with the populated project cache. On a fresh checkout, omit `--offline` to fill it from npm. Skip the install if dependencies are already current. The individual checks are `npm test`, `npm run typecheck` and `npm run build`.

In the same environment, `npm run ingest:dry` queries California and Grants.gov separately. It prints counts and five random records per source without writing grant data. It includes all forecasts before the filtering planned in 1A.5.

## Decisions

- Use Astro's default static build and empty folder placeholders to keep the layout in Git without starting later steps. The sample test checks the required Node major version.
- Use a commit-only Codex identity to avoid reading or changing the owner's global Git configuration.
- Infer both record types from strict Zod schemas so validation and TypeScript stay in sync. Zod was already cached through Astro and is now a direct dependency.
- Map source labels to unique categories in first-seen order so aliases do not produce duplicate tags. Date helpers accept a clock instant for repeatable tests across California midnight.
- Keep only the fields used from ten real detail responses in `tests/fixtures/federal/` to exclude response tokens and unrelated data. Use the current status because a posted grant may retain its old forecast.
- Use four workers and retry failed requests after 1 and 2 seconds. Node 26 runs the TypeScript entry point directly. A local declaration types the approved JavaScript-only html-to-text package.
- California fixtures retain ten real rows and the separate table count, omitting search indexes and unused metadata. All 26 live listings were active, so a clearly marked test varies a real row to exercise forecast handling.
- Preserve the original deadline time and any matching explanation alongside the percentage. Treat a $1 range minimum as a placeholder for both observed maximums ($190,000 and $1,000,000).

## Problems and lessons

- Grants.gov sometimes omits the inactive detail section. Validate only the current one. Fixture tests initially failed on HTML entity decoding and timer mocking. They now check decoded titles and the exact delays requested from Node's promise timers.
- Three category warnings came from Grants.gov's explanatory “Other” label. All mapped to Other and counted.
- The read-only sandbox blocked initial writes and npm registry access. Project-scoped writes and an approved registry install worked. npm confirmed the cache and dependency directory are inside `grant`.
- Both APIs were tested on 2026-12-30 and worked without a key. The field names in `plan.md` come from those live responses.
- `jq` was not installed on the owner's computer. Use Node or Python to inspect JSON.

## Waiting on owner

Compare these five random listings with the California portal. All five were active with ongoing deadlines and no matching requirement on 2026-12-30.

- [1131](https://www.grants.ca.gov/?p=1131) — State Water Resources Control Board, Replacing, Removing, or Upgrading Underground Storage Tanks, grant, amount not listed.
- [1848](https://www.grants.ca.gov/?p=1848) — State Treasurer's Office, CPCFA Exempt Facility Bond Financing Program, loan, $1,500,000 to $550,000,000.
- [1647](https://www.grants.ca.gov/?p=1647) — Department of Public Health, Civil Money Penalty Reinvestment, grant, amount not listed.
- [129153](https://www.grants.ca.gov/?p=129153) — Department of Housing and Community Development, 2025 Multifamily Finance Super NOFA – Los Angeles, grant and loan, amount not listed.
- [59151](https://www.grants.ca.gov/?p=59151) — Ocean Protection Council, Senate Bill 1 Sea Level Rise Adaptation – Track 1, grant, $200,000 to $1,500,000.

## Parked ideas

- Grants.gov includes IV&V Test Agency listings. Ask the owner about handling these before any exclusion.

## Session log

- **2026-12-30, Codex:** Owner confirmed 1A.3. Added California conversion, fixtures and dry run. All 26 records converted. Stopped at the 1A.4 owner check.
- **2026-12-30, Codex:** Implemented the federal dry run and tested ten fixtures. All 798 details converted. Stopped at the 1A.3 owner check.
- **2026-12-30, Codex:** Completed 1A.2. Added grant and archive validation, category mappings and California date helpers. All 37 tests passed, including winter and summer midnight boundaries.
- **2026-12-30, Codex:** Set up Git, Astro, TypeScript 6, Vitest, agent instructions and local caches. Verified the offline install and all three checks.
- **2026-12-30, Claude Code (Opus 5.6):** Added the "Stay on task" scope and stopping rules to `plan.md`, as asked by the owner. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Reviewed outside criticism against live data and updated `plan.md`, as approved by the owner. Email alerts are now Phase 2 and the application checker is Phase 3. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Added the "Stay inside the project folder" rule to `plan.md`, as asked by the owner. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Added "When something is unclear" to `plan.md`, as approved by the owner. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Tested both APIs, agreed the plan with the owner, and wrote `plan.md` and `notes.md`. No code written.
