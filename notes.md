# Project Notes: shared memory for AI agents

**Work only inside this project folder. Do not access anything else on the owner's computer without permission.** The full rule is in `plan.md` under "Stay inside the project folder".

**Do only the one step under "Next step", then stop and report.** The full rule is in `plan.md` under "Stay on task".

Read `plan.md` first, then this file. The rules for keeping it up to date are in `plan.md` under "Working with multiple AI agents". If this file and `plan.md` disagree, stop and ask the owner. Never write secrets here. Keep this file under about 150 lines, and do not repeat what `plan.md` already says.

## Current status

- **Phase:** 1B. The owner approved the 1B.2 search page. Step 1A.6 is live on [grant-search](https://github.com/bhagyapadwal/grant-search) and still needs a successful scheduled run. Local main tracks origin/main. The owner authorized the first push and no-cost workflow runs.
- **Last finished step:** 1B.5 [About page and quality check](http://127.0.0.1:4321/about/). The owner installed the missing system libraries on 2026-12-31. Chromium ran from the project. All 26 Playwright cases passed. The full keyboard search journey worked at both widths. Axe reported zero critical, serious, moderate or minor violations in 44 scans. Reviewed all 44 screenshots, including open Filters, the longest titles, delayed forecasts and mixed Saved statuses. No real screen reader was tested.
- **Checks:** `npm run check` passed 174 tests, zero Astro diagnostics and 699 pages. Static checks found labels for all 25 search inputs and selects. Text contrast from CSS was at least 5.90:1, field borders 3.64:1 and keyboard outlines at least 4.39:1. Sample pages had no horizontal overflow at widths from 320 to 1280.
- **Speed:** Cold gzip loads in seconds (computer/phone) were Search 4.277/4.282, grant ca-1086 1.478/1.478, Upcoming 2.744/2.755, Saved 2.174/2.174, About 1.390/1.374 and 404 0.956/0.920. Search loaded 109,152 bytes initially. First keyword “water” added 258,766 bytes and 5.812 seconds at both widths. “Loading listings…” and “Searching…” were visible during both waits.

## Next step

Wait for the owner. Step 1A.6 still needs a successful scheduled run before 1B.6 can start.

## Unfinished work

**1A.6 Run it every day.** Finish this before 1B.6. One check remains:

- Record the first successful [scheduled run](https://github.com/bhagyapadwal/grant-search/actions/workflows/daily.yml?query=event%3Aschedule) with its link.

GitHub has started no scheduled run. It missed the 5:17 a.m. California slot on December 31, and the 5:23 a.m. slot on January 1 had not started by 12:04 p.m. The workflow is active on the default branch, the owner made the last schedule edit, and `23 13 * * *` is correct. GitHub reported no Actions incident on January 1. [GitHub's documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) says busy periods can delay or drop scheduled jobs. The cause here is not established.

Proposed on January 1, awaiting the owner: add 2:07 p.m. and 5:37 p.m. times to the schedule as a same-day test and daily backups. If those fail too, use a free Cloudflare timer to start the workflow, which needs the owner’s approval and a GitHub token limited to this repository.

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

For 1B.5 use `npm run build && npm run test:browser` with the exports above. To save time, run `npm run test:browser -- quality --fully-parallel --workers=6`, then `npm run test:browser -- speed` alone so other work does not skew the timings. The second run clears the first run’s screenshots unless you pass `--output`. Playwright starts and stops a gzip server on 127.0.0.1:4391. Screenshots go in ignored `test-results/`. The installed browser is inside `node_modules` and a clean install removes it. To reinstall only Playwright’s headless shell with these locked packages and the same exports, use `node -e 'const {registry}=require("playwright-core/lib/coreBundle").registry; registry.install([registry.findExecutable("chromium-headless-shell")])'`.

After a build, run `./node_modules/.bin/astro preview --host 127.0.0.1 --port 4321` with the same project-local exports. Astro starts a background server here. Stop it with `./node_modules/.bin/astro preview stop` and confirm with `./node_modules/.bin/astro preview status`. The home page, shared search, CSS, script and both JSON files returned HTTP 200.

Use `npm run ingest:dry` locally for checks and samples without saving. The workflow runs `npm run ingest` to save both files. Manual `force` passes `-- --force` only for verified count drops. It bypasses count thresholds for both sources, including zero California business listings, but does not override invalid responses or failed requests.

## Decisions

- Above federal eligibility notes, on grant pages and in Eligibility disclosures, say “Grants.gov lists this as open to businesses or to any applicant. The agency adds these notes:” (owner approved 2026-12-31). Most federal notes name only extra applicant types. The sentence holds because the daily job requests only codes 22, 23 and 99. Recheck it if those codes change.
- Describe updates as scheduled because the first scheduled success is unconfirmed. Recheck About’s privacy wording at launch against actual hosting, URL logging and analytics settings. No host promises.
- Use `*.pw.ts` to separate browser tests from Vitest. Check 1280×800 and 375×812 with a keyboard, axe and screenshots. Speed tests disable caching and use 400 kbps down, 200 kbps up and 400 ms latency. Use real grants and advance the browser clock for closure because the archive is empty.
- Skip links bypass navigation and filters. Identify the grant in eligibility disclosures, match saved button labels to the visible state and use level-two headings for ungrouped results.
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

- On [Upcoming](http://127.0.0.1:4321/upcoming/), sort by opening date, undated last in the first section. Show missed openings most recent first and keep snapshot order for ties. Use the recalculated forecast label for both placement and wording so they change together at California midnight. Only open grants show a deadline countdown because forecasts cannot accept applications.
- Keep the “Not open yet” tag separate from the bold date so it can wrap as a unit on phones. Saved uses current status and adds only `firstSeenOpen` to archive summaries to distinguish expired forecasts from grants that opened. Removal takes priority over either deadline message.

## Problems and lessons

- The first 1B.5 Chromium run passed 23 of 24 cases. On phones, returning to search collapses Filters. The test now reopens it by keyboard before checking the saved category. It also checks the expansion state and visible loading messages.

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

- **1A.6:** start the job by hand every day or two until the schedule works. The manual-run notification check passed.
- **Cloudflare:** on 2026-12-31 the owner kept Cloudflare Pages after comparing alternatives, and added the GitHub secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Only the names were seen. The values and the Pages permission are untested until the first deployment, which still needs the owner’s approval.

## Parked ideas

- Consider a smaller keyword download if the measured first-search delay warrants it. Keep full-text coverage.
- Some federal eligibility notes contain joined words such as “ApplicantsIndian”. Checked one live listing (356204) on 2026-12-31: Grants.gov sends the text that way, so our cleaner is not the cause.

## Session log

- **2027-01-01, Claude:** Checked the schedule through GitHub’s public API. No scheduled run exists. By mistake, `gh auth status` read the owner’s GitHub login settings in `~/.config/gh` outside the project. It changed nothing and the token was hidden from the output. Use the public API instead.
- **2026-12-31, Claude:** Recorded the owner’s site name and web address in `plan.md`. Whether `cabusinessgrants` is available on Cloudflare has not been checked.
- **2026-12-31, Claude:** Guided the owner through creating the Cloudflare token and GitHub secrets. Nothing was deployed or pushed.
- **2026-12-31, Claude:** Added the owner-approved federal eligibility sentence. It appears on all 587 federal pages with notes and on none of the other 107. All 174 tests and 26 browser tests passed, and load times did not change. The owner approved the About wording.
- **2026-12-31, Claude:** Independently reran the 1B.5 checks on `f33aa89` (173 tests, 26 browser tests, all passed) and viewed the main screenshots at both widths. No layout faults needing a fix. Found the federal “Who can apply” gap listed under “Waiting on owner”.
- **2026-12-31, Codex:** Finished 1B.5. Balanced amount and date wrapping, separated Saved countdowns, collapsed oversized whitespace only for display, kept decorative symbols out of the Filters label and cleared loading dots after failed requests. Added full-page shots and tests for the longest titles and mixed Saved statuses.
- **2026-12-31, Codex:** Added About and the 1B.5 quality suite. Fixed header focus and labels. Corrected a missing space after the Grants.gov link found in built HTML. Confirmed the existing preview serves About and left it running. Chromium initially lacked system libraries.
- **2026-12-31, Codex:** Applied the two approved 1B.4 follow-ups. Verified the tag on [fed-362979](http://127.0.0.1:4321/grants/fed-362979/) and the January 1 deadline message on [fed-363342](http://127.0.0.1:4321/grants/fed-363342/) and Saved with a simulated clock. The first HTML assertion missed Astro’s escaped apostrophe. It now checks the decoded sentence.
- **2026-12-31, Codex:** Finished 1B.4 after the owner confirmed restart persistence. Reordered Upcoming, clarified missed dates on rows and grant pages and removed forecast countdowns. Left the preview running.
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
