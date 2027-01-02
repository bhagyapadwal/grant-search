# Project Notes: shared memory for AI agents

**Work only inside this project folder. Do not access anything else on the owner's computer without permission.** The full rule is in `plan.md` under "Stay inside the project folder".

**Do only the one step under "Next step", then stop and report.** The full rule is in `plan.md` under "Stay on task".

Read `plan.md` first, then this file. The rules for keeping it up to date are in `plan.md` under "Working with multiple AI agents". If this file and `plan.md` disagree, stop and ask the owner. Never write secrets here. Keep this file under about 150 lines, and do not repeat what `plan.md` already says.

## Current status

- **Phase:** 1B. The owner approved the 1B.2 search page. Step 1A.6 is live on [grant-search](https://github.com/bhagyapadwal/grant-search) and finished on 2027-01-01. Local main tracks origin/main. The owner authorized the first push and no-cost workflow runs.
- **1A.6 evidence:** the first [scheduled run](https://github.com/bhagyapadwal/grant-search/actions/runs/53198161906) passed on January 1 at 12:53 p.m. California time. It published 690 grants (26 California open, 456 federal open, 208 upcoming) and the first 5 archived ones. A [manual run](https://github.com/bhagyapadwal/grant-search/actions/runs/52910719458) also passed. The owner made the latest schedule edit (`da7581f`) and received the [failure notification](https://github.com/bhagyapadwal/grant-search/actions/runs/52911001673).
- **Last finished step:** 1B.5 [About page and quality check](http://127.0.0.1:4321/about/). The owner installed the missing system libraries on 2026-12-31. Chromium ran from the project. All 26 Playwright cases passed. The full keyboard search journey worked at both widths. Axe reported zero critical, serious, moderate or minor violations in 44 scans. Reviewed all 44 screenshots, including open Filters, the longest titles, delayed forecasts and mixed Saved statuses. No real screen reader was tested.
- **1B.6 is live but unfinished.** The [first deployment](https://github.com/bhagyapadwal/grant-search/actions/runs/53211521894) published `384c07b` to [cabusinessgrants.pages.dev](https://cabusinessgrants.pages.dev/) on 2027-01-01 at 2:47 p.m. California time. All 711 live files matched the local build byte for byte. Missing pages returned 404, JSON revalidated with 304 and no cookies were set. All 14 quality tests and the 6 phone speed tests passed against the live site. `npm run check` passed 188 tests.
- **Earlier 1B.5 checks.** Static checks found labels for all 25 search inputs and selects. Text contrast from CSS was at least 5.90:1, field borders 3.64:1 and keyboard outlines at least 4.39:1. Sample pages had no horizontal overflow at widths from 320 to 1280.
- **1B.6 speed checks.** Cold gzip loads in seconds (computer/phone) were Search 4.248/4.254, grant 1.493/1.472, Upcoming 2.748/2.740, Saved 2.181/2.170, About 1.402/1.382 and 404 0.939/0.919. Search loaded 108,042 bytes. First keyword “water” added 257,335 bytes and 5.756/5.775 seconds. Loading messages were visible.

## Next step

Finish 1B.6: see “Unfinished work” and “Waiting on owner”. Every push to main deploys the site. The owner approved this on 2027-01-01, and `cabusinessgrants.pages.dev` is the only approved address. Ask before using another.

## Unfinished work

- Partly done: a daily update reaches the live site by itself. The owner started a [daily run](https://github.com/bhagyapadwal/grant-search/actions/runs/53222342015) by hand on 2027-01-01 at 4:22 p.m. It published `97798db` and deployed it in under two minutes, and the live `grant-list.json` update time moved from 12:53 p.m. to 4:23 p.m. Only the update times changed, not the listings. Still to confirm: a run started by the schedule does the same. None has started since the first deployment.
- Done: a failed build leaves the live site unchanged. With the owner’s approval, a deliberately failing test was pushed on 2027-01-01. The [run](https://github.com/bhagyapadwal/grant-search/actions/runs/53218339628) failed at `npm run check` and skipped the upload. A marker file never appeared, all 711 live files stayed identical and the site kept answering. The change was reverted (`d9677f9`) and the next deployment passed.
- Done: a code change deploys itself. The [About change](https://github.com/bhagyapadwal/grant-search/actions/runs/53214297908) (`81f6f09`) went live about a minute after the push on 2027-01-01, and the live page matched the local build.
- Keep watching the schedule. GitHub started no run for the 5:17 a.m. slot on December 31, and the January 1 run began 7.5 hours after its 5:23 a.m. slot, 46 minutes after the owner added the 2:07 p.m. and 5:37 p.m. backups. Which slot it served is not shown publicly. On January 1, neither the 2:07 p.m. nor the 5:37 p.m. run had started by 6:13 p.m. The owner then switched to hourly tries from 5:23 a.m. to 5:23 p.m. (`784a4c3`). `scripts/updated-today.ts` ends a scheduled try early once the live site shows both sources updated that day in California. It reads the live site so that a failed deployment is retried too. Still to confirm on GitHub: the first try on January 2 updates the site and a later one stops early. If whole days are still missed, ask the owner about a free Cloudflare timer that starts the workflow.

## How to run

Use Node 26 and npm from the project root. Run this in a subshell to keep temporary files and tool settings here for the session.

```bash
(
mkdir -p .tmp .local-home .cache
export HOME="$PWD/.local-home" TMPDIR="$PWD/.tmp" XDG_CACHE_HOME="$PWD/.cache"
export XDG_CONFIG_HOME="$HOME/config" XDG_DATA_HOME="$HOME/data"
export npm_config_userconfig="$HOME/npmrc" npm_config_globalconfig="$HOME/npm-global"
export PLAYWRIGHT_BROWSERS_PATH=0 ASTRO_TELEMETRY_DISABLED=1
export WRANGLER_SEND_METRICS=false WRANGLER_LOG_PATH="$XDG_CONFIG_HOME/.wrangler/logs"
npm ci --offline --no-fund
npm run check
)
```

The offline install was verified with the populated project cache. On a fresh checkout, omit `--offline` to fill it from npm. Skip the install if dependencies are already current. The individual checks are `npm test`, `npm run typecheck` and `npm run build`.

For browser checks use `npm run build && npm run test:browser` with the exports above. To save time, run `npm run test:browser -- quality --fully-parallel --workers=6`, then `npm run test:browser -- speed --output=test-results/speed` alone so other work does not skew the timings. The separate output folder preserves the first run’s screenshots. Playwright starts and stops a gzip server on 127.0.0.1:4391. Screenshots go in ignored `test-results/`. The installed browser is inside `node_modules` and a clean install removes it. To reinstall only Playwright’s headless shell with these locked packages and the same exports, use `node -e 'const {registry}=require("playwright-core/lib/coreBundle").registry; registry.install([registry.findExecutable("chromium-headless-shell")])'`.

After a build, run `./node_modules/.bin/astro preview --host 127.0.0.1 --port 4321` with the same project-local exports. Astro starts a background server here. Stop it with `./node_modules/.bin/astro preview stop` and confirm with `./node_modules/.bin/astro preview status`. The home page, shared search, CSS, script and both JSON files returned HTTP 200.

Use `npm run ingest:dry` locally for checks and samples without saving. The workflow runs `npm run ingest` to save both files. Manual `force` passes `-- --force` only for verified count drops. It bypasses count thresholds for both sources, including zero California business listings, but does not override invalid responses or failed requests.

- To redeploy the latest main without collecting data, open [Deploy to Cloudflare Pages](https://github.com/bhagyapadwal/grant-search/actions/workflows/deploy.yml), select **Run workflow**, select **main**, then **Run workflow**. Check the production address and update dates.
- To [roll back](https://developers.cloudflare.com/pages/configuration/rollbacks/), let any running deployment finish. In Cloudflare, open **Workers & Pages → cabusinessgrants → Deployments**, find the last good production deployment under **All deployments**, open **… → Rollback to this deployment** and confirm. Verify the site. Fix or revert the bad code on main before the next push or daily update replaces the rollback.

## Decisions

- Push, manual and daily deployments use `deploy.yml`. Separate [queues](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency) for collection and production keep the caller from blocking its own deploy. Each allows up to 100 waiting jobs or runs. Check out main under the production lock, run `npm run check` and skip if main advanced. Only the data job needs write access.
- Run manual workflows on main. Only a successful data push sets the deploy flag. Report collection errors in a final job so good data publishes first, even though GitHub normally skips jobs after a failure. An unchanged snapshot, failed check, failed push or notification test cannot start deployment.
- Only the final step gets the two secrets. Create a missing Pages project only on HTTP 404 with Wrangler’s project error 8000007. Verify exact subdomain and production branch every time before uploading `dist/`. A [random suffix](https://developers.cloudflare.com/pages/get-started/direct-upload/) leaves an empty project. Stop and ask the owner. Suppress Wrangler output, logs and metrics. Wrangler 4.177.0 can exit zero before confirmation, so check for a new successful production deployment and block uploads while one is active.
- [Pages defaults](https://developers.cloudflare.com/pages/configuration/serving-pages/) serve directory indexes, static JSON and the root `404.html` with status 404 for missing paths. Normal JSON requests revalidate via ETag and zero max-age. On 2027-01-01 the owner asked for a small `public/_headers`: `X-Frame-Options: DENY` everywhere, and one-year browser caching for the hashed `/_astro/` files. Missing files still return `no-store`. The owner then approved a Content-Security-Policy that loads only our own files. `astro.config.mjs` keeps styles out of the HTML so the policy can stay strict. It blocks outside tools such as analytics or an email sign-up service until `public/_headers` allows them, and it would also block code that Cloudflare features add to pages. The browser test server sends the same policy, and a test checks that it blocks only injected code. Test changes with `wrangler pages dev dist --ip 127.0.0.1 --port 4392` and the exports above, because Astro’s preview ignores this file.
- Above federal eligibility notes, on grant pages and in Eligibility disclosures, say “Grants.gov lists this as open to businesses or to any applicant. The agency adds these notes:” (owner approved 2026-12-31). Most federal notes name only extra applicant types. The sentence holds because the daily job requests only codes 22, 23 and 99. Recheck it if those codes change.
- Keep “scheduled” because runs can be late or missed. About accurately describes local search and storage. Even without analytics, Cloudflare processes [IP addresses](https://www.cloudflare.com/privacypolicy/) and [requested URLs](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/zone/http_requests/), including queries on reload or shared links. The owner approved the sentence on About that says so. No claim about retention. Recheck it if analytics or the host changes.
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

- The owner set the schedule to `23 13`, `7 22` and `37 1` daily (UTC) from their own GitHub account so a dropped run has backups. Do not edit these lines. The owner asked for the GitHub Actions schedule to be marked “subject to change” in the public code.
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

- The first polling test timed out because fake timers missed Node’s promise timer. Mocking that module directly fixed it. Offline clean install and Wrangler version worked inside the project despite npm warnings about esbuild and workerd postinstall scripts. Verified local Wrangler logs under `.local-home/config/.wrangler/logs`.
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

- **After deployment**, open [California Business Grant Finder](https://cabusinessgrants.pages.dev/) on a computer and phone. Confirm it looks right on both and typing in search feels quick on the phone.
- **Own domain (optional):** the owner can get a name.com domain free for one year only. Advised staying on the free address through 1B.7 and claiming a domain only if they will pay to renew it, because a lapsed domain breaks links and could be bought by someone else. Cloudflare can keep hosting either way. Saved grants do not carry over to a new address.

## Parked ideas

- Consider a smaller keyword download if the measured first-search delay warrants it. Keep full-text coverage.
- Some federal eligibility notes contain joined words such as “ApplicantsIndian”. Checked one live listing (356204) on 2026-12-31: Grants.gov sends the text that way, so our cleaner is not the cause.

## Session log

- **2027-01-01, Claude:** Added the owner-approved “already updated today” check for the hourly schedule, with 11 tests (199 in total, all passed). Checked the step against the live site and which steps run in each case. Did not touch the owner's schedule line. The browser tests were not rerun because no page code changed.
- **2027-01-01, Claude:** Confirmed that the owner's manual daily run updated the live site without an upload by hand. Pulled the new data. No code changes.
- **2027-01-01, Claude:** Added the owner-approved security policy. All 188 tests, 16 quality tests and 12 speed tests passed, with load times within 0.1 seconds of before.
- **2027-01-01, Claude:** Found that the history was rewritten locally and on GitHub at 3:11 p.m. to drop co-author lines, with identical files. I did not do it, so it was probably the owner. Updated the commit IDs in these notes. Older GitHub runs still show the old IDs. Add no attribution lines to commits.
- **2027-01-01, Claude:** Added `public/_headers`. In Cloudflare’s local simulator, both rules applied, another page could not embed the site, a copy without the rule could be embedded, and all 14 quality tests passed. The owner then approved the upload, and both rules are confirmed on the live site.
- **2027-01-01, Claude:** Added the owner-approved Cloudflare sentence to About and published it.
- **2027-01-01, Claude:** Reviewed `384c07b` line by line, confirmed `queue: max` in GitHub’s docs and error 8000007 in Wrangler’s source, reran the checks, pushed main and verified the live site.
- **2027-01-01, Codex** prepared and tested 1B.6 locally with fake Pages responses. Left the preview running and the approved site text unchanged.
- **2027-01-01, Claude:** Confirmed the first scheduled run and finished 1A.6. Rebased local main onto the new data, which changed local commit IDs. All 174 tests and the 14 page tests passed with it. The speed tests were not rerun because no code changed. Two archived pages showed the right wording.
- **2027-01-01, Claude:** Checked the schedule through GitHub’s public API. No scheduled run exists. By mistake, `gh auth status` read the owner’s GitHub login settings in `~/.config/gh` outside the project. It changed nothing and the token was hidden from the output. Use the public API instead.
- **2026-12-31, Claude:** Recorded the owner’s site name and web address in `plan.md`. Whether `cabusinessgrants` is available on Cloudflare has not been checked.
- **2026-12-31, Claude:** Guided the owner through creating the Cloudflare token and GitHub secrets. Nothing was deployed or pushed.
- **2026-12-31, Claude:** Added the owner-approved federal eligibility sentence. It appears on all 587 federal pages with notes and on none of the other 107. All 174 tests and 26 browser tests passed, and load times did not change. The owner approved the About wording.
- **2026-12-31, Claude:** Independently reran the 1B.5 checks on `22dce70` (173 tests, 26 browser tests, all passed) and viewed the main screenshots at both widths. No layout faults needing a fix. Found the federal “Who can apply” gap listed under “Waiting on owner”.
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
- **2026-12-30, Codex** set up 1A.6, resolved the initial Git conflict, confirmed the manual data update and recorded owner confirmation of the notification test.
- **2026-12-30, Codex** completed 1A.1–1A.5 with real fixtures, owner comparisons, two live runs and 694 visible listings.
- **2026-12-30, Claude Code (Opus 5.6)** prepared the plan and notes with the owner, including scope and folder rules, and moved email alerts to Phase 2.
