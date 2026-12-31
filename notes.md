# Project Notes: shared memory for AI agents

**Work only inside this project folder. Do not access anything else on the owner's computer without permission.** The full rule is in `plan.md` under "Stay inside the project folder".

**Do only the one step under "Next step", then stop and report.** The full rule is in `plan.md` under "Stay on task".

Read `plan.md` first, then this file. The rules for keeping it up to date are in `plan.md` under "Working with multiple AI agents". If this file and `plan.md` disagree, stop and ask the owner. Never write secrets here. Keep this file under about 150 lines, and do not repeat what `plan.md` already says.

## Current status

- **Phase:** 1A. Local Git repository on main.
- **Last finished step:** 1A.2, shared grant format and California dates.
- **In progress:** 1A.3, federal fetch and conversion. Only the owner check remains.
- **Tests:** `npm run check` passed with 57 tests, no Astro diagnostics and a successful static build. Live run on 2026-12-30 matched both hitCounts (459 posted, 339 forecasted, 798 converted, 0 failed).

## Next step

**1A.3 owner check.** Await confirmation of the five records below. Address any discrepancies before marking 1A.3 complete. The owner also requested 1A.4, which has not started.

## Unfinished work

The five federal comparisons under “Waiting on owner” are pending.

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

In the same environment, `npm run ingest:dry` queries Grants.gov and prints counts and five random records without writing grant data. It includes all forecasts before the filtering planned in 1A.5.

## Decisions

- Use Astro's default static build and empty folder placeholders to keep the layout in Git without starting later steps. The sample test checks the required Node major version.
- Use a commit-only Codex identity to avoid reading or changing the owner's global Git configuration.
- Infer both record types from strict Zod schemas so validation and TypeScript stay in sync. Zod was already cached through Astro and is now a direct dependency.
- Map source labels to unique categories in first-seen order so aliases do not produce duplicate tags. Date helpers accept a clock instant for repeatable tests across California midnight.
- Keep only the fields used from ten real detail responses in `tests/fixtures/federal/` to exclude response tokens and unrelated data. Use the current status because a posted grant may retain its old forecast.
- Use four workers and retry failed requests after 1 and 2 seconds. Node 26 runs the TypeScript entry point directly. A local declaration types the approved JavaScript-only html-to-text package.

## Problems and lessons

- Grants.gov sometimes omits the inactive detail section. Validate only the current one. Fixture tests initially failed on HTML entity decoding and timer mocking. They now check decoded titles and the exact delays requested from Node's promise timers.
- Three category warnings came from Grants.gov's explanatory “Other” label. All mapped to Other and counted.
- The read-only sandbox blocked initial writes and npm registry access. Project-scoped writes and an approved registry install worked. npm confirmed the cache and dependency directory are inside `grant`.
- Both APIs were tested on 2026-12-30 and worked without a key. The field names in `plan.md` come from those live responses.
- `jq` was not installed on the owner's computer. Use Node or Python to inspect JSON.

## Waiting on owner

Please compare the 2026-12-30 random sample with Grants.gov, including the unusual test listing and old forecast. Dates below are opening and deadline. Forecast dates are estimates.

- [PAR-25-211](https://www.grants.gov/search-results-detail/356925) — NIH, Precision Probiotic Therapies, posted grant, 2024-10-31 to 2027-06-02, amount not listed.
- [PAR-28-030](https://www.grants.gov/search-results-detail/359827) — NIH, ClinGen Genomic Curation Expert Panels, posted grant, 2026-12-03 to 2029-05-25, maximum $175,000.
- [RFA-RM-28-002](https://www.grants.gov/search-results-detail/363799) — NIH Director's New Innovator Award, forecast grant, 2027-03-15 to 2027-08-19, $475,000 minimum and maximum.
- [IVV-FT-OPP-11192026112006](https://www.grants.gov/search-results-detail/364292) — IV&V Test Agency, posted grant, 2026-11-19 to 2027-11-19, $1 to $10.
- [FOR-FD-23-006](https://www.grants.gov/search-results-detail/341723) — FDA OMHHE REACH, forecast cooperative agreement, 2023-01-03 to 2023-03-03, amount not listed.

## Parked ideas

- Grants.gov includes IV&V Test Agency listings. Ask the owner about handling these before any exclusion.

## Session log

- **2026-12-30, Codex:** Implemented the federal dry run and tested ten fixtures. All 798 details converted. Stopped at the 1A.3 owner check.
- **2026-12-30, Codex:** Completed 1A.2. Added grant and archive validation, category mappings and California date helpers. All 37 tests passed, including winter and summer midnight boundaries.
- **2026-12-30, Codex:** Set up Git, Astro, TypeScript 6, Vitest, agent instructions and local caches. Verified the offline install and all three checks.
- **2026-12-30, Claude Code (Opus 5.6):** Added the "Stay on task" scope and stopping rules to `plan.md`, as asked by the owner. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Reviewed outside criticism against live data and updated `plan.md`, as approved by the owner. Email alerts are now Phase 2 and the application checker is Phase 3. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Added the "Stay inside the project folder" rule to `plan.md`, as asked by the owner. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Added "When something is unclear" to `plan.md`, as approved by the owner. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Tested both APIs, agreed the plan with the owner, and wrote `plan.md` and `notes.md`. No code written.
