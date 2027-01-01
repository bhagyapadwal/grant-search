# Project Notes: shared memory for AI agents

**Work only inside this project folder. Do not access anything else on the owner's computer without permission.** The full rule is in `plan.md` under "Stay inside the project folder".

**Do only the one step under "Next step", then stop and report.** The full rule is in `plan.md` under "Stay on task".

Read `plan.md` first, then this file. The rules for keeping it up to date are in `plan.md` under "Working with multiple AI agents". If this file and `plan.md` disagree, stop and ask the owner. Never write secrets here. Keep this file under about 150 lines, and do not repeat what `plan.md` already says.

## Current status

- **Phase:** 1B. The owner approved the 1B.2 search page. Step 1A.6 is live on [grant-search](https://github.com/bhagyapadwal/grant-search) and still needs a successful scheduled run. Local main tracks origin/main. The owner authorized the first push and no-cost workflow runs.
- **In progress:** 1B.4 is implemented but unfinished pending a real browser restart check.
- **Last finished step:** 1B.3, grant pages and a static 404. On 2026-12-31, after being asked to check the 1B.2 Professional list search page at computer and phone width, the owner replied "everything looks fine". Only `src/lib/grants.ts` accesses the current and archived snapshots for the website.
- **Tests:** `npm run check` passed with 163 tests, zero Astro diagnostics and 698 pages built. The preview served matching HTML at all 694 grant URLs, Search, Saved and Upcoming. There are no archived records in this snapshot. Fixture tests cover closure, removal, return to open status and archive expiry.
- **Verification limits:** Temporary DOM and storage stand-ins exercised the built controls on 485 open results and 209 federal forecasts, including blocked storage, removal, incomplete page data and California date changes. Forecasts matched the collector on three later dates. T3’s browser lacks system libraries and there is no project-local test browser. Persistence across a real restart, layout on computer and phone, and actual keyboard and screen reader use remain unverified.

## Next step

Do step **1B.4 Saved and upcoming grants** in `plan.md`. The owner said to start it on 2026-12-31, after getting links to the finished 1B.3 pages, and asked for GPT to do it.

Only the browser check below remains for 1B.4. Wait for the owner. Do not start 1B.5.

## Unfinished work

**1B.4 Saved and upcoming grants.** Verify persistence in a real browser at the same preview address. The automated storage test reloads from a stand-in only.

**1A.6 Run it every day.** Finish this before 1B.6. One check remains:

- Check the [scheduled runs](https://github.com/bhagyapadwal/grant-search/actions/workflows/daily.yml?query=event%3Aschedule) and record the first successful one with its link. The next slot is January 1, 2027, at 5:23 a.m. California time. If that run is missing too, ask the owner about another way to trigger the job.

At 10:47 a.m. California time on December 31, GitHub still showed no run for the 5:17 a.m. slot. The workflow was active on the default branch `main` with the correct UTC schedule from 9:45 p.m. the prior evening. Both manual runs had finished. The run history and Actions checks on `3c35408` showed no scheduled attempt or job log. The grant collector never started for that slot.

The [reported runner delay](https://www.githubstatus.com/incidents/7tc25rmr251l) ended before the workflow was created. [GitHub's troubleshooting guide](https://docs.github.com/en/actions/how-tos/troubleshoot-workflows#scheduled-workflows-running-at-unexpected-times) lists scheduling delays, dropped jobs and inactive schedule accounts. The available records do not establish which, if any, occurred here.

The [manual run](https://github.com/bhagyapadwal/grant-search/actions/runs/52910719458) passed with both options off. It fetched 26 California and 798 federal records without failures. The [workflow commit](https://github.com/bhagyapadwal/grant-search/commit/3c354080a6059a49eb2802369a36a679032a42ac) changed only the two source timestamps. The owner confirmed receiving GitHub's notification for the [deliberate failure](https://github.com/bhagyapadwal/grant-search/actions/runs/52911001673), which stopped before checkout.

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

After a build, run `./node_modules/.bin/astro preview --host 127.0.0.1 --port 4321` with the same project-local exports. Astro starts a background server here. Stop it with `./node_modules/.bin/astro preview stop` and confirm with `./node_modules/.bin/astro preview status`. The home page, shared search, CSS, script and both JSON files returned HTTP 200.

Use `npm run ingest:dry` locally for checks and samples without saving. The workflow runs `npm run ingest` to save both files. Manual `force` passes `-- --force` only for verified count drops. It bypasses count thresholds for both sources, including zero California business listings, but does not override invalid responses or failed requests.

## Decisions

- Use Astro's default static build and empty folder placeholders to keep the layout in Git without starting later steps. The sample test checks the required Node major version.
- Use a commit-only Codex identity to avoid reading or changing the owner's global Git configuration.
- Infer both record types from strict Zod schemas so validation and TypeScript stay in sync. Zod was already cached through Astro and is now a direct dependency.
- Map source labels to unique categories in first-seen order so aliases do not produce duplicate tags. Date helpers accept a clock instant for repeatable tests across California midnight.
- Keep only the fields used from ten real detail responses in `tests/fixtures/federal/` to exclude response tokens and unrelated data. Use the current status because a posted grant may retain its old forecast.
- Use four workers and retry failed requests after 1 and 2 seconds. Node 26 runs the TypeScript entry point directly. A local declaration types the approved JavaScript-only html-to-text package.
- California fixtures retain ten real rows and the separate table count, omitting search indexes and unused metadata. All 26 live listings were active, so a clearly marked test varies a real row to exercise forecast handling.
- Preserve the original deadline time and any matching explanation alongside the percentage. Treat a $1 range minimum as a placeholder for both observed maximums ($190,000 and $1,000,000).

- Source counts track listings before filtering so hidden forecasts do not trigger drop checks. A California business count drop over 50% warns. Invalid or incomplete California results retain the previous source. More than 5% federal detail failures preserves the last good count and timestamp while saving good changes.
- The public list is `grants`. For matching nonempty numbers prefer an open entry, then an existing public ID, then California. Keep the second source record in `secondaryListings` for recovery during outages. Sort all lists by ID.
- Use California calendar days. Keep delayed forecasts through day 180 and undated forecasts through the one-year update anniversary. Hide undated forecasts without an update date. Expire archived entries on day 180.
- Serialize manual and scheduled runs. Pull with autostash after collection and stop if main's data changed during the fetch. Check before publishing only the two data files. Report collection failure after publishing so healthy source updates survive.
- Manual `test_failure` exits before checkout so the notification check cannot affect grant data. Both manual options default to off.

- The owner confirmed changing the schedule line to `23 13 * * *` from their own GitHub account (commit `9e318d6`). That 1A.6 owner check is complete. Do not edit the line.
- Reuse the daily job's read-only `readState` validation at build time. Keep the archive separate for grant pages. Generate `/grant-list.json` with summaries and source timestamps and `/grant-search.json` with the four keyword fields keyed by ID so the browser can defer the larger download. The list includes eligibility notes and geography for open results only. Removing the primary official URLs in 1B.3 reduced it to 97,512 bytes gzipped on December 31.
- Sort Newest by `firstSeenOpen` so a former forecast counts when first seen open. Search titles go to the local grant page. Keep the second source link in results for cross-listings and show both links on the grant page.

- Use the largest listed amount (maximum, otherwise minimum) for amount sorting. Break sort ties by deadline. Stack the two amount menus to fit the sidebar. Stack row contents at 900px and collapse filters at 700px to leave room for long titles.
- Use California calendar days for source age, and check the date again on return to the page and once a minute while open.

- Use one static route for current and archived grants so the address survives closure. Recompute forecast labels when the California date changes. Hide details on closure while keeping the title, agency, search and official links.
- The back link on a grant page returns to the visitor's tab, words and filters when they came from search, and goes to Upcoming or Saved for visitors from those lists. Other visitors go to `/`. Show California's deadline timestamps as a plain closing time, and hide a midnight time because it means none was given.
- Share the header, footer and date checks with search. Keep contact details as escaped text because source fields can contain free-form notes. Use Astro’s container with Vitest to render fixture pages without adding a browser or dependency.

- Store one localStorage entry per grant so a damaged entry does not block the others. Saved embeds the current and archived page summaries together to avoid a second request that could fail or return a different build. Only known pages get links.
- Use the same forecast date rules in the collector and browser. Recheck on California date changes and keep date arithmetic for forecasts usable in browsers without Temporal.

## Problems and lessons

- On 2026-12-31, Claude Code ran `astro preview status` without the project-local exports. Going by Astro's code, that created or updated `~/.config/astro/config.json`, outside `grant`, with a notice date and Astro's default telemetry setting. That command's code sends no telemetry. With the owner's permission, the file was checked and deleted the same day. It held only those two values. The empty `~/.config/astro` folder was then removed too, also with permission. Use the exports for every Astro command, including `status` and `stop`.
- Until December 31, the schedule line was last edited by the `codex@localhost` identity. GitHub's documentation says failure emails for scheduled runs go to its last editor, so the owner might not get them. The earlier notification test was a manual run and did not cover this. It is not known whether this also caused the missed run.
- Plain pull with rebase tried to replay the local history again after the merge. Aborted the replay, verified origin/main was already an ancestor and added `--ff-only` to the pull. It succeeded without rewriting local commits.
- The first pull hit an add/add conflict with GitHub’s initial Python `.gitignore`. Aborted the rebase and merged both histories to preserve the original data commit. Kept both sets of rules with an exception for `src/lib/`, which the Python template would otherwise hide.
- The sandbox stalled Node's Bash subprocess checks. Stopped that attempt and reran the isolated shell checks with mocked commands and timeouts successfully.
- The first cross-listing transition test incorrectly included the open California row on day one. Corrected the input so it first appears on day two. The original date assertions now pass.
- Grants.gov sometimes omits the inactive detail section. Validate only the current one. Fixture tests initially failed on HTML entity decoding and timer mocking. They now check decoded titles and the exact delays requested from Node's promise timers.
- Three category warnings came from Grants.gov's explanatory “Other” label. All mapped to Other and counted.
- The read-only sandbox blocked initial writes and npm registry access. Project-scoped writes and an approved registry install worked. npm confirmed the cache and dependency directory are inside `grant`.
- Both APIs were tested on 2026-12-30 and worked without a key. The field names in `plan.md` come from those live responses.
- `jq` was not installed on the owner's computer. Use Node or Python to inspect JSON.

## Waiting on owner

- **1B.4:** In a regular browser window, [save a grant](http://127.0.0.1:4321/grants/ca-193827/), quit the browser fully, reopen [Saved](http://127.0.0.1:4321/saved/) in the same profile, confirm the grant remains and choose Remove.
- **1B.4 preview:** [Search](http://127.0.0.1:4321/) and [Upcoming](http://127.0.0.1:4321/upcoming/) have Save on each row. Open a forecast and use Back to Upcoming to return to the list.
- **1A.6:** start the job by hand every day or two until the schedule works. The manual-run notification check passed.
- **Before 1B.6:** choose a site name. The site uses "California Business Grant Finder" until then.

## Parked ideas

None.

## Session log

- **2026-12-31, Codex:** Implemented 1B.4, fixed the initial forecast label type error by preserving the listing type, and checked the built scripts and existing preview. Awaiting the restart check. No data, mockup or dependency changes.
- **2026-12-31, Claude Code (Opus 5.6):** Reviewed 1B.3. All 694 pages matched the saved data. Fixed the back link, which dropped the search, and raw timestamps on eight California pages.
- **2026-12-31, Codex:** Completed 1B.3 and checked the built site. Left the existing [preview](http://127.0.0.1:4321/) running. Examples include [full details](http://127.0.0.1:4321/grants/ca-193827/), [missing amount](http://127.0.0.1:4321/grants/ca-195684/), [loan](http://127.0.0.1:4321/grants/ca-1848/), [forecast](http://127.0.0.1:4321/grants/fed-359142/) and [long title](http://127.0.0.1:4321/grants/fed-357288/).

- **2026-12-31, Claude Code (Opus 5.6):** Reviewed 1B.2, matched 12 searches and filters against the saved data, and recorded the owner's approval. No code changes.
- **2026-12-31, Codex:** Built and tested the 1B.2 search page, including the approved design edits below in the local commit. Owner review pending. Left the mockup untracked and data unchanged.

- **2026-12-31, Claude Code (Opus 5.6):** Made `frontend_design.html` with three mockups, as asked by the owner. They chose "2. Professional list", now recorded in `plan.md`. A script with a stand-in browser checked counts, filters and all 485 grant pages. The layout was not checked visually because T3's preview browser needs system libraries that require `sudo`. No website code. Mockup stays untracked.
- **2026-12-31, Codex:** Completed 1B.1 with a shared loader, two static JSON endpoints and four tests. Checked both built files against the snapshot and verified the website's data access. No data changes.
- **2026-12-31, Claude Code (Opus 5.6):** Recorded the owner's schedule confirmation and their decision to hide test listings, now step 1B.8 in `plan.md`. No code changes.
- **2026-12-31, Claude Code (Opus 5.6):** Recorded the owner's approval to start 1B before 1A.6 is finished. Added design preferences, a design check in 1B.2 and the new schedule time to `plan.md`. Rebased local main onto the schedule change made on GitHub. Nothing pushed.
- **2026-12-31, Codex:** Traced the missing 1A.6 run to scheduling before job startup. Verified the live workflow, GitHub history and incident timing. No workflow or data changes.
- **2026-12-30, Codex:** Recorded the owner's confirmation of the failure notification. Only the scheduled run remains for 1A.6.
- **2026-12-30, Codex:** Pushed main and verified the successful manual run and its data commit. Used the approved temporary credential for the push and workflow tests. Triggered the intentional failure after the owner enabled notifications.
- **2026-12-30, Codex:** Connected the approved public repository and resolved the initial ignore file conflict for 1A.6.
- **2026-12-30, Codex:** Added and locally checked the daily and manual workflow for 1A.6.
- **2026-12-30, Codex:** Owner confirmed 1A.4. Completed 1A.5. Two live runs produced the same 694 visible listings, excluding 130 stale forecasts including FDA REACH.
- **2026-12-30, Codex:** Owner confirmed 1A.3. Added California conversion, fixtures and dry run. All 26 records converted. Stopped at the 1A.4 owner check.
- **2026-12-30, Codex:** Implemented the federal dry run and tested ten fixtures. All 798 details converted. Stopped at the 1A.3 owner check.
- **2026-12-30, Codex:** Completed 1A.2. Added grant and archive validation, category mappings and California date helpers. All 37 tests passed, including winter and summer midnight boundaries.
- **2026-12-30, Codex:** Set up Git, Astro, TypeScript 6, Vitest, agent instructions and local caches. Verified the offline install and all three checks.
- **2026-12-30, Claude Code (Opus 5.6):** Added the "Stay on task" scope and stopping rules to `plan.md`, as asked by the owner. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Reviewed outside criticism against live data and updated `plan.md`, as approved by the owner. Email alerts are now Phase 2 and the application checker is Phase 3. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Added the "Stay inside the project folder" rule to `plan.md`, as asked by the owner. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Added "When something is unclear" to `plan.md`, as approved by the owner. No code written.
- **2026-12-30, Claude Code (Opus 5.6):** Tested both APIs, agreed the plan with the owner, and wrote `plan.md` and `notes.md`. No code written.
