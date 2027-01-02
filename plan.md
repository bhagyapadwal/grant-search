# California Business Grant Finder: Project Plan

A free public website where California businesses can search and filter government grants and loans they can apply for.

- **This file (`plan.md`)** says what we are building and in what order.
- **`notes.md`** says where the work stands right now. Every AI agent must keep it up to date (see [Working with multiple AI agents](#working-with-multiple-ai-agents)).

Grant counts in this plan were measured on 2026-12-30 and will change daily.

---

## Decisions already made

Do not change these without asking the project owner.

| Topic | Decision |
|---|---|
| Audience | California businesses |
| Sources | Grants.gov (federal) and the California Grants Portal |
| Finding grants | Keyword search plus filters. No questionnaire or match score |
| Main view | Two tabs: **California** first, then **Federal** |
| AI features | None, in any phase, including the application checker |
| Accounts | None. Email alerts come in Phase 2 |
| Loans | Included, with a visible **Loan** tag |
| Upcoming grants | Included, with out-of-date forecasts hidden |
| Saved grants | Stored in the visitor's browser, on that device only |
| Storage | JSON files. A database arrives only in Phase 2 |
| Running cost | $0 per month, apart from a domain. Any cost for sending email in Phase 2 needs the owner's approval first |
| Revenue | None. It is a free public tool |
| Deadline | None. Work in order, one step at a time |

## Phases

| Phase | What it delivers |
|---|---|
| **1A** | The daily job that collects, cleans and saves grant data |
| **1B** | The public website that displays it |
| **2** | Email alerts |
| **3** | The application checker |

Finish and launch each phase before starting the next one.

---

## Working with multiple AI agents

Different AI agents will work on this project, and a new agent remembers nothing from earlier sessions. `notes.md` is the shared memory that lets one pick up where another stopped.

### To start any agent, paste this

> Work only inside this project folder (`grant`). Do not access anything else on my computer without my permission. Read `plan.md` and `notes.md` in full. Check that the notes match the actual code and git history. If `plan.md` and `notes.md` disagree, stop and ask me. Otherwise, tell me the current status, then do only the one step under "Next step". Follow the "Stay on task" rules in `plan.md`, and stop and report when that step is done.

### Stay inside the project folder

**This rule comes before every other instruction in this plan.** The project folder is `grant` (`/home/frenrirr/grant` on the owner's computer).

- **Do not leave the folder.** Do not read, search, list, create, change, move or delete anything outside it without the owner's permission. This includes other projects, personal files, browser data, saved passwords, SSH keys and system settings.
- **Ask first, every time.** Say exactly what you need, why, and whether you will only read it or also change it. Permission covers that one request only. If there is no answer, do not do it.
- **Keep installs inside the project.** No global installs, no `sudo`, and no changes to global git, shell or system settings without permission. Temporary files, package caches and test browsers go inside the project too, and are left out of git.
- **Use only the online services this plan needs:** the two grant sources, their public web pages, the npm package registry and official documentation. Ask before using any other service, and before the first push to GitHub or the first deployment to Cloudflare.
- **Never send the owner's files or personal information anywhere** without permission.
- **If you leave the folder by accident,** stop, tell the owner exactly what was accessed, and record it in `notes.md`.

### Stay on task

These rules are strict and apply to every agent and model.

**Scope: one step per session.** Work only on the step under "Next step" in `notes.md`, unless the owner names a different one. Before changing anything, state in a few lines which step you are doing, which files you expect to change, and which "Done when" checks you must pass.

| Allowed | Not allowed without the owner's approval |
|---|---|
| Work the step's "Done when" checks need | Starting the next step, or any part of a later one |
| Tests for that work | Features, pages, settings or options that the plan does not mention |
| Fixing bugs this step caused, or that block it | Rewriting, renaming, reformatting or upgrading code the step does not need to touch |
| Updating `notes.md` | Editing `plan.md`, or creating extra documents and reports |
| Small choices the plan leaves open, recorded in `notes.md` | Changing a decision, the grant format, or a "Done when" check |

**If you notice something outside the step,** do not act on it. Add one line under "Parked ideas" in `notes.md` and return to the step.

**Before every commit,** read the full `git diff`. If the step does not need one of your changes, undo that change. Never undo work that is not yours.

**Never make a check pass by cheating.** Do not delete, skip or weaken a test, invent data, or say something works without running it.

**Stop and report to the owner when any of these happens:**

1. The step's "Done when" checks all pass. **Do not start the next step until the owner says so.**
2. An **[Owner check]** or an owner decision is all that is left, or nothing more can be done without it.
3. The same problem is still there after 3 different attempts to fix it.
4. The step needs something not allowed above, an unapproved library or service, any cost, or access outside the project folder.
5. The step turns out to be much larger than described, or needs changes that belong to another step.
6. Tests that passed before now fail, and this step did not cause it.
7. `plan.md` and `notes.md` disagree.
8. The owner says stop. Stop immediately, even in the middle of a task.

**When you stop,** update `notes.md`, commit only work that passes `npm run check`, and list anything unfinished. Then give a short report and wait:

- **Step** and whether it is finished, unfinished or blocked
- **Checks run** and their real results
- **Files changed**
- **What you need from the owner,** if anything

Do not stop to ask about small choices that are already allowed. Decide, record the choice and continue.

### Rules for every agent

1. **Start** by reading `plan.md` and `notes.md`, then run `git status` and the tests. If the notes and the code disagree, trust the code and correct the notes. If the notes and `plan.md` disagree, stop and ask the owner.
2. **Do one step, then stop.** Take steps in order, apart from exceptions the owner has approved and written into this plan, and follow "Stay on task". A step is finished only when its "Done when" check passes. For anything marked **[Owner check]**, never confirm it yourself. List the links and a one-line summary for each under "Waiting on owner" in `notes.md`, then ask the owner. The step stays unfinished until they confirm.
3. **Update `notes.md`** after every finished step, before stopping, and whenever something surprising turns up. Do not leave it for the end, because a session can stop without warning.
4. **Run `npm run check` before every commit.** If it fails, fix the problem. If you cannot, leave the work uncommitted and record it under "Unfinished work". Commit the code and the `notes.md` update together after each step.
5. **Be honest in the notes.** Record failing tests, skipped work and guesses as exactly that.
6. **Never write secrets** such as API tokens in `notes.md`, the code or git.
7. **Ask the owner** before changing a decision in this plan, adding a paid service or adding a new data source. Once a change is agreed, update `plan.md`.
8. **Use only the approved libraries** listed under "Technology". Ask the owner before adding any other, and explain why the existing ones are not enough.
9. **Run `git pull --rebase` before every push.** From step 1A.6 onward, the daily job also commits to the main branch.
10. **Never edit or commit `data/grants.json` or `data/archive.json` yourself** from step 1A.6 onward. Only the daily job changes them. If the format changes, run the job from GitHub to rebuild them.

### When something is unclear

**Working rules**

| Unclear case | What to do |
|---|---|
| `plan.md` and `notes.md` disagree | **Stop and ask the owner, who will settle it.** Quote both versions and say where each one is. Do not pick a side or edit either file to make them match. Once the owner decides, update both files |
| The plan does not say what to do | If the choice is small and easy to reverse, pick the simplest option and record it in `notes.md` with the reason. Ask the owner about anything that affects cost, privacy, scope or what visitors are told |
| The owner is not available to answer | Record the question under "Waiting on owner" in `notes.md`, and continue only with parts of the current step that do not depend on the answer. If there are none, stop |

**Grant data and search rules**

| Unclear case | What to do |
|---|---|
| A grant's deadline is today | Keep showing it, marked "Closes today", using California's date |
| A forecast has only one date, and it is in the future | Show it as "Expected", with the other date as "not announced" |
| A date is vague, such as "Late 2027" | Show the original wording and never guess an exact date |
| The same grant appears in both sources | Keep both records unless the official numbers match. If they match, show one grant with both official links, and let it appear under both tabs |
| Several categories are selected | Show grants that match any of them. Different kinds of filter narrow each other: category *and* amount *and* deadline |
| Only a maximum or minimum amount is listed | Treat the missing end as open, so the grant still appears if the ranges could overlap |

### What `notes.md` contains

| Section | Contents |
|---|---|
| Current status | Phase, step, and whether the tests pass |
| Next step | The exact next action, specific enough for an agent with no other context |
| Unfinished work | Anything half-done, and which files it touches |
| How to run | Commands that have been confirmed to work |
| Decisions | Choices made while building, with the reason |
| Problems and lessons | What went wrong, what fixed it, and what not to try again |
| Waiting on owner | Questions, accounts or approvals needed |
| Parked ideas | Things noticed outside the current step, one line each. Not to be worked on until the owner approves |
| Session log | One short entry per session, newest first: date, agent, what changed |

Replace outdated information instead of piling new text on top. Keep `notes.md` under about 150 lines by shortening the oldest log entries, and never repeat requirements that are already in `plan.md`.

---

## How the system works

```text
Grants.gov ────────┐
                   ├─> daily job ─> data/grants.json ─> build ─> static website ─> visitor
data.ca.gov ───────┘   (Phase 1A)                       (Phase 1B)
```

Visitors never contact the government APIs. If a source is down, the site keeps showing the last good data.

### Technology

| Part | Choice |
|---|---|
| Language | TypeScript, on Node 26 |
| Website | Astro, built as static pages |
| Interactive parts | Plain TypeScript. No React, Preact, Vue or similar |
| Styling | Plain CSS with shared variables for colours and spacing. No Tailwind or component library |
| Search | Our own simple text match. No search library |
| Tests | Vitest for logic, Playwright for the main visitor journeys |
| Daily job | GitHub Actions runs our schedule. **Subject to change**, because it skipped the December 31, 2026 run and started the January 1, 2027 run hours late |
| Hosting | Cloudflare Pages, deployed from GitHub Actions |

**Approved libraries**

| Use | Libraries |
|---|---|
| Website and data | `astro`, `zod` (validates records), `html-to-text` (cleans descriptions) |
| Development only | `typescript`, `@astrojs/check`, `@types/node`, `vitest`, `@playwright/test`, `@axe-core/playwright`, `wrangler` |

Use TypeScript 6, not 7, until `@astrojs/check` supports it. Version 0.9.12 accepts only 5 and 6.

**Standard commands**

| Command | What it does |
|---|---|
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the types |
| `npm run build` | Builds the site |
| `npm run check` | Runs all three above. Required before every commit |
| `npm run ingest:dry` | Runs the data job and prints a summary without changing any files (added in 1A.3) |

The free Cloudflare Pages plan allows 20,000 files per site. This site needs roughly 1,000 to 2,000.

### Why there is no database yet

The full text of all 824 records is about 1.5 MB, or 350 KB compressed. Searching it took 2 to 3 milliseconds on a computer. Visitors only read data, and a single daily job writes it. To make a later switch cheap, **all website code must load grants through `src/lib/grants.ts`** and never read the JSON files directly.

### Folder layout

```text
plan.md, notes.md         project plan and shared agent memory
AGENTS.md, CLAUDE.md      short pointers to the two files above
data/grants.json          clean data, committed daily by the job
data/archive.json         recently closed grants, kept for 180 days
scripts/ingest/           Phase 1A: fetch, convert, check, save
src/lib/grants.ts         the only place the website loads grant data
src/lib/schema.ts         the shared grant format
src/lib/dates.ts          the only place dates are compared
src/pages/                website pages
tests/                    tests, with saved API responses in tests/fixtures/
.github/workflows/        daily job and deployment
```

---

## The shared grant format

Both sources are converted into this one format.

```ts
type Grant = {
  id: string;                    // "fed-356893" or "ca-195663"
  source: "federal" | "california";
  status: "open" | "upcoming";
  title: string;
  number: string | null;         // official opportunity number
  agency: string;
  fundingTypes: ("grant" | "loan" | "cooperative-agreement" | "contract" | "other")[];
  categories: string[];          // our shared list, see below
  shortText: string;             // first ~200 characters of the description
  description: string;           // clean text, no HTML
  eligibilityNotes: string | null;
  amountMin: number | null;      // null means "not listed"
  amountMax: number | null;
  matching: { required: boolean | null; note: string | null };
  opens: string | null;          // YYYY-MM-DD
  opensNote: string | null;      // original wording if vague, such as "Late 2027"
  deadline: {
    kind: "date" | "ongoing" | "not-listed";
    date: string | null;         // YYYY-MM-DD
    note: string | null;         // original wording, including any time given
  };
  forecastLabel: "expected" | "may-be-delayed" | "date-not-announced" | null;
  geography: string | null;
  contact: { name: string | null; email: string | null; phone: string | null };
  officialUrl: string;
  alsoListedAt: { source: "federal" | "california"; url: string } | null; // same grant in the other source
  guidelinesUrl: string | null;
  firstSeen: string;             // the day our job first saw it, open or upcoming
  firstSeenOpen: string | null;  // the day our job first saw it open; null while upcoming
  sourceUpdated: string | null;
};
```

`data/grants.json` also stores, for each source, the time of the last successful fetch and the record count. For California, it also stores the size of the whole table, which the safety checks need.

`firstSeenOpen` matters because a forecast keeps the same ID when it opens. 189 of the 459 open federal grants were forecasts first, so alerts based only on `firstSeen` would miss them.

### Closed grants

When a published grant closes or disappears from its source, the job moves a short record to `data/archive.json`. Its page then says so instead of becoming a dead link.

```ts
type ArchivedGrant = {
  id: string;
  source: "federal" | "california";
  title: string;
  agency: string;
  deadline: string | null;       // YYYY-MM-DD
  officialUrl: string;
  firstSeen: string;
  firstSeenOpen: string | null;
  reason: "closed" | "removed";  // deadline passed, or no longer listed or shown
  archivedOn: string;            // removed from the archive 180 days later
};
```

Never archive grants because a source failed. If a grant returns, take it out of the archive and restore its original `firstSeen` and `firstSeenOpen` dates, so it does not trigger alerts as if it were new.

### Date rules

These apply to the daily job, the website and the email alerts.

- Store dates as `YYYY-MM-DD` text and compare them as text.
- Get today's date in California with `new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())`.
- **Never use `new Date("2026-12-31")` for a deadline.** JavaScript reads it as UTC, so it displays as December 30 in California.
- Keep all of this in `src/lib/dates.ts`, with tests.

### Shared categories

A grant can have several. Any category not in this table goes to **Other** and prints a warning, so it can be added.

| Our category | Grants.gov | California |
|---|---|---|
| Agriculture & Food | Agriculture; Food and Nutrition | Agriculture; Food & Nutrition; Animal Services |
| Arts & Libraries | Humanities | Libraries and Arts |
| Business, Housing & Community | Business and Commerce; Community Development; Housing; Opportunity Zone Benefits | Housing, Community and Economic Development |
| Consumer Protection | Consumer Protection | Consumer Protection |
| Disadvantaged Communities | none seen | Disadvantaged Communities |
| Disaster Relief | none seen | Disaster Prevention & Relief |
| Education & Workforce | Education; Employment, Labor and Training | Education; Employment, Labor & Training |
| Energy | Energy | Energy |
| Environment & Water | Environment; Natural Resources | Environment & Water; Parks & Recreation |
| Health & Social Services | Health; Income Security and Social Services | Health & Human Services |
| Law & Justice | Law, Justice and Legal Services | Law, Justice, and Legal Services |
| Science & Technology | Science and Technology and other Research and Development; Information and Statistics | Science, Technology, and Research & Development |
| Transportation | none seen | Transportation |
| Veterans & Military | none seen | Veterans & Military |

Some category names contain commas. Split California's list on semicolons only.

---

# Phase 1A: Collect the data

**Goal:** `data/grants.json` updates itself every day with clean, checked data from both sources.

## Source 1: Grants.gov (federal)

No API key is needed. The API guide states no rate limit, so stay polite: at most 4 requests at once, and retry failures with a growing delay.

**Get the list.** Send this request twice, once with `posted` (459 records) and once with `forecasted` (339):

```http
POST https://api.grants.gov/v1/api/search2
Content-Type: application/json

{ "rows": 1000, "startRecordNum": 0, "oppStatuses": "posted", "eligibilities": "22|23|99" }
```

- Eligibility codes: `22` for-profit companies other than small businesses, `23` small businesses, `99` unrestricted.
- Results are in `data.oppHits` and the total is in `data.hitCount`. If the total is higher than the number received, fetch the next page.

**Get the details.** Send one request per grant, every day. In testing, all 798 requests succeeded without a retry. The list has no "last updated" field, so fetching only changed grants could leave amounts and descriptions out of date.

```http
POST https://api.grants.gov/v1/api/fetchOpportunity
Content-Type: application/json

{ "opportunityId": 356893 }
```

Open grants keep their details in `data.synopsis`. Forecasted ones use `data.forecast`, with some different field names:

| Our field | Open (`synopsis`) | Forecasted (`forecast`) |
|---|---|---|
| `agency` | `data.agencyDetails.agencyName` | same |
| `description` | `synopsisDesc` | `forecastDesc` |
| `opens` | `postingDateStr` | `estSynopsisPostingDateStr` |
| `deadline` | `responseDateStr`, `responseDateDesc` | `estApplicationResponseDateStr`, `estApplicationResponseDateDesc` |
| `amountMin`, `amountMax` | `awardFloor`, `awardCeiling` | same |
| `matching` | `costSharing` (true or false) | same |
| `fundingTypes` | `fundingInstruments` | same |
| `categories` | `fundingActivityCategories` | same |
| `eligibilityNotes` | `applicantEligibilityDesc` | same |
| `contact` | `agencyContactName`, `agencyContactEmail`, `agencyContactPhone` | same |
| `guidelinesUrl` | `fundingDescLinkUrl` | same, rarely filled in |

Official page: `https://www.grants.gov/search-results-detail/{id}`

## Source 2: California Grants Portal

No API key is needed. One request returns every matching record with full details (26 records):

```http
GET https://data.ca.gov/api/3/action/datastore_search_sql?sql=...

SELECT * FROM "111c8c88-21f6-453c-ae2c-b4785a0624f5"
WHERE "ApplicantType" ILIKE '%business%' AND LOWER("Status") IN ('active', 'forecasted')
```

Also fetch the size of the whole table, including closed grants (2,071 rows). The safety checks use it:

```sql
SELECT COUNT(*) FROM "111c8c88-21f6-453c-ae2c-b4785a0624f5"
```

URL-encode the SQL. If the resource ID stops working, look up the current one at `https://data.ca.gov/api/3/action/package_show?id=california-grants-portal`.

| Our field | California field |
|---|---|
| `id` | `PortalID` |
| `number` | `GrantID` |
| `agency` | `AgencyDept` |
| `description` | `Purpose` and `Description` |
| `eligibilityNotes` | `ApplicantTypeNotes` |
| `fundingTypes` | `Type` (`Grant`, `Loan` or `Grant; Loan`) |
| `opens`, `deadline` | `OpenDate`, `ApplicationDeadline` |
| `amountMin`, `amountMax` | `EstAmounts` |
| `matching` | `MatchingFunds`, `MatchingFundsNotes` |
| `geography` | `Geography` |
| `contact` | `ContactInfo` |
| `guidelinesUrl` | `GrantURL` |

Official page: `https://www.grants.ca.gov/?p={PortalID}`, which redirects to the listing.

## Cleaning rules

| Situation | Rule |
|---|---|
| Amount is `none`, `None`, blank or `0` | Treat as not listed. Only about a third of sampled federal grants had a usable maximum |
| California amount is `Between $1.00 and $1,000,000.00` | The $1 is a placeholder. Store only the maximum |
| California amount starts with `Dependant on number of submissions` | Treat as not listed (18 of 26) |
| California deadline is `Ongoing` | Use `kind: "ongoing"` (18 of 26) |
| Federal deadline shows `12:00:00 AM` | It is a date with no real time. Never convert its time zone, or it can shift by a day. See "Date rules" |
| California matching funds is a percentage such as `25%` | Set `required: true` and keep the percentage as the note |
| The text `None` appears in any field | Treat as empty |
| Descriptions contain HTML | Convert to plain text and keep paragraph breaks. Treat all source text as untrusted |
| A link does not start with `http://` or `https://` | Drop it |

**Funding tags.** Every record shows its type. Loans are tagged **Loan** (4 California records), and the one listing that offers both gets **Grant** and **Loan**. A few federal records are procurement contracts, so they are tagged **Contract** instead of being presented as grants.

**Forecasts.** Compare each forecast's expected opening date and deadline with today. Agencies often abandon forecasts without removing them, so old ones are hidden:

| Dates | Action | Count |
|---|---|---|
| Deadline has passed | Hide | 101 |
| Both dates in the future | Show as "Expected" | 160 |
| Opening date passed, deadline still in the future | Show as "May be delayed" | 47 |
| Opening date passed, no deadline | Show as "May be delayed" for 180 days after the opening date, then hide | 1 (hidden) |
| Only one date is given, and it is in the future | Show as "Expected", with the other date as "not announced" | 0 |
| No dates, updated by the agency within the past year | Show as "Date not announced" | 2 |
| No dates, not updated for over a year | Hide | 28 |

That leaves 209 upcoming grants to show.

## Safety checks

The job must never replace good data with bad data. "Keep the previous data" below applies to one source at a time.

| Check | Action |
|---|---|
| **Any source:** the request fails, or the reply is not in the expected format | Keep the previous data |
| **Federal:** fewer list records arrive than `hitCount` promises | Keep the previous data |
| **Federal:** the count falls by more than 50% since the last good run | Keep the previous data |
| **Federal:** one grant's details fail after retries | Keep that grant's previous version and update the rest. Skip it if it is new, and try again the next day |
| **California:** the whole table has shrunk by more than 10% since the last good run | Keep the previous data, because the reply is probably incomplete |
| **California:** the whole table looks complete, but no business grants are found | Keep the previous data, because a field or label has probably changed |
| **California:** the whole table looks complete, and the number of business grants drops sharply | Accept the new data and log a warning. With only 26 grants, large drops can be real |
| **Any record** has no ID, title, agency or official link | Reject it and log it |

- When a source keeps its previous data, or more than 5% of federal details fail, still save whatever is good. Do not move that source's "last updated" time forward, and mark the run as failed so GitHub notifies the owner.
- Provide a manual "force" option for when a blocked change turns out to be real.
- If details often fail when run from GitHub, tell the owner and suggest fetching only new and changed grants.

## Steps

### 1A.1 Set up the project
Create the git repository, Astro project, TypeScript, Vitest and folder layout. Set up the standard commands. Add an `AGENTS.md` that states the "Stay inside the project folder" and "Stay on task" rules, the approved-library rule and the two git rules (9 and 10), and tells agents to read `plan.md` and `notes.md` first, and a `CLAUDE.md` containing `@AGENTS.md`. Keep caches inside the project: set npm's `cache` in the project's `.npmrc`, set `PLAYWRIGHT_BROWSERS_PATH=0` when installing and running Playwright, and add the cache and temporary folders to `.gitignore`. Fill in "How to run" in `notes.md`.

**Done when:** `npm run check` passes with a sample test, nothing was installed outside the project folder, and the first commit exists.

### 1A.2 Define the grant format
Write `src/lib/schema.ts` with the format above, checks that validate a record, and the category table. Write `src/lib/dates.ts` following the date rules.

**Done when:** tests show that valid records pass, broken ones are rejected, and a deadline of today counts as open in California even when it is already tomorrow in UTC.

### 1A.3 Fetch and convert federal grants
Save about 10 real API responses as fixtures, covering open, forecasted, missing amount and missing deadline. Build the converter against them, add `npm run ingest:dry`, then run it live.

**Done when:**
- Fixture tests pass, and the live record count matches `hitCount`.
- **[Owner check]** 5 random grants match their Grants.gov pages.

### 1A.4 Fetch and convert California grants
Use the same approach. Fixtures must cover a loan, a mixed grant and loan, an ongoing deadline and a matching percentage.

**Done when:**
- Fixture tests pass.
- **[Owner check]** 5 random records match the California portal.

### 1A.5 Combine, check and save
Merge both sources, combine grants whose official numbers match, apply the forecast rules and safety checks, and carry `firstSeen` and `firstSeenOpen` over from the previous file. Move closed and removed grants to the archive. Write the records in a fixed order so daily changes are easy to read in git.

**Done when:** running the job twice in a row changes nothing except the "last updated" times, and tests cover:
- Every row of the safety check and forecast tables
- A forecast that opens: `firstSeen` stays the same and `firstSeenOpen` is filled in
- A closed grant, a removed grant, a returning grant, and a source failure that archives nothing
- A grant listed in both sources, and a vague date

### 1A.6 Run it every day

> **Approved exception (2026-12-31):** steps 1B.1 to 1B.5 may go ahead while 1A.6 waits for its first successful scheduled run. **1A.6 must be finished before 1B.6 starts.** Until then, the owner starts the job by hand on GitHub every day or two so the data stays fresh.

Add a GitHub Actions workflow with a daily schedule and a manual button. The owner set the schedule to `23 13-23,0-1 * * *` on 2027-01-01: every hour from 5:23 a.m. to 5:23 p.m. in California (an hour later in summer), because GitHub skipped or delayed runs. Once the live site shows that both sources were updated that day, later scheduled tries stop early. Runs started by hand always update. It runs the job, pulls the latest code, then commits `data/grants.json` and `data/archive.json`.

**Only the owner changes the schedule line, from their own GitHub account.** GitHub sends failure emails for scheduled runs to whoever last edited it, so an agent's edit could send them nowhere.

**Done when:**
- One manual run and one scheduled run both succeed.
- **[Owner check]** You made the latest change to the schedule line from your own GitHub account.
- **[Owner check]** You received GitHub's notification for a deliberately failed run.

> GitHub turns off scheduled workflows in public repositories after 60 days without activity. The daily commit should prevent this. If the data stops updating, check here first.

---

# Phase 1B: Build the website

**Goal:** a business owner can find a relevant grant, understand the basics and reach the official listing, on a phone or a computer.

## Pages

| Page | Contents |
|---|---|
| **Home / search** | Search box, **California** and **Federal** tabs, filters, result counts and grant cards |
| **Grant page** | One per grant, at `/grants/{id}`, including recently closed ones |
| **Upcoming** | Forecasted grants, with their "Expected", "May be delayed" or "Date not announced" label |
| **Saved** | Grants bookmarked on this device |
| **About** | Sources, limits of the data, privacy and disclaimer |

## Design preferences

**Status: chosen by the owner on 2026-12-31. 1B.2 can start.**

- **Overall feel:** professional and plain, not flashy. In the owner's words: "This is a grant finder not like a sales pitch."
- **Design:** "2. Professional list" in `frontend_design.html`. Filters stay at the side, and grants run as rows in deadline order. The file is a mockup to follow for looks, not code or data to reuse as is.
- **Colours:** the ones in that design. The owner named no others to use or avoid.
- **Example websites:** none given.
- **Site name and logo:** "California Business Grant Finder", shown as plain text (chosen by the owner on 2026-12-31). No logo has been chosen.
- **Web address:** `cabusinessgrants.pages.dev`, so the Cloudflare Pages project name is `cabusinessgrants` (chosen by the owner on 2026-12-31). If it is taken, ask the owner before using another.

Whatever the style, keep text easy to read and meet the accessibility rules in 1B.5. Never copy another site's logo, images or text.

## California and Federal tabs

- **California** opens first. **Federal** is second, with a short note that these grants are nationwide and mostly for health research.
- Each tab shows its number of matches, and searching updates both. If the open tab has no matches but the other does, say so and link to it.
- Search words and filters stay in place when switching tabs.
- **Do not rank or filter by the "small business" eligibility code.** It looks helpful but backfires: 94% of the open grants listing it are health-related, compared with 4% of the "unrestricted" grants that do not.

Without tabs, 18 of the 26 California listings would sit at the very bottom of the results, because they have no fixed deadline.

## Search and filters

- **Keyword:** title, agency, number and full description. Every word typed must appear, in any order, ignoring capital letters
- **Category:** the most prominent filter, because about 80% of open federal results are health-related
- **Funding type:** grant, loan, cooperative agreement, contract, other
- **Agency**
- **Award amount:** a range, plus an "Include grants with no amount listed" box that is ticked by default
- **Deadline:** next 30 days, next 90 days, any date, ongoing
- **Matching funds:** required or not required

Sort by nearest deadline (default), newest or largest amount. Put ongoing and unlisted deadlines after dated ones. Keep the open tab, search words and filters in the page address so a search can be shared or bookmarked.

**Loading:** send a compact list first (about 100 KB compressed). Load the full descriptions (about 350 KB compressed) only when a visitor first uses keyword search. Convert the search text to lower case once, after loading, and wait 150 milliseconds after the last keystroke before searching.

## Rules for displaying data

- Show "Amount not listed" and "Deadline not listed" instead of blanks or `$0`.
- Check deadlines in the browser too, in case the data is a day old, following the date rules. Hide closed grants from lists, and show the closed message on their pages.
- Show when each source was last updated, with a visible warning if it is more than 3 days old.
- Federal grants are nationwide and some have location limits written in their text. Show the eligibility notes clearly and never claim that a business qualifies.
- Explain "cooperative agreement", "matching funds" and "reimbursement" in plain words.
- Tell visitors to confirm details on the official page before applying.
- State clearly that the site is independent and not run by any government agency. Do not use government seals or logos.

## Steps

### 1B.1 Load the data
Build `src/lib/grants.ts` and generate the compact list and the full search text from `data/grants.json`.

**Done when:** tests pass and no other website file reads the JSON directly. This includes the archive.

### 1B.2 Search page
Follow "Design preferences" above. Build the tabs, cards, keyword search, filters, sorting and shareable address. Write the filter logic as separate, tested functions. Include a helpful "no results" message with a button to clear filters.

**Done when:**
- Each filter works alone and combined, including several categories at once and grants with only one amount listed.
- California opens first, both tabs show correct counts, and reloading keeps the tab and search.
- The page works at phone width.
- **[Owner check]** You have opened the page and approve how it looks, at both computer and phone width. The agent must start a local preview and give you the link. Do not start 1B.3 before this, because later pages reuse the same style.

### 1B.3 Grant pages
Show the key facts, tags, description, eligibility notes, contact details and a clear "View official listing" button. For archived grants, show a short page: "This grant closed on [date]" or "This grant is no longer listed", with the official link and a link back to search. For a forecast whose expected deadline passed without it opening, say "This grant's expected deadline has passed, and we never saw it open." (approved by the owner on 2026-12-31). Add a helpful "page not found" page for anything older.

**Done when:** every current and archived record has a page, archived grants never appear in search, and records with missing amounts, dates or contacts still read well.

### 1B.4 Saved and upcoming grants
Add a save button to cards and grant pages. Store the ID, title and deadline in the browser so a grant that later closes still appears, marked "Closed" or "No longer listed". Build the Upcoming page.

**Done when:** saved grants survive a browser restart, a removed grant is handled properly and out-of-date forecasts do not appear.

### 1B.5 About page and quality check
Write the About page. Check keyboard use, screen reader labels, colour contrast (WCAG 2.1 AA) and speed on a slow phone connection.

**Done when:** automated accessibility checks find no serious problems, and the whole search journey works by keyboard alone.

### 1B.6 Launch
**Do not start until 1A.6 is finished.**

Deploy to Cloudflare Pages from GitHub Actions after each code change on the main branch and after each daily data update. Build and deploy inside the daily workflow itself, because a commit made by a workflow does not normally start another one.

**Done when:**
- A code change deploys itself, a daily update appears without manual work, and a failed build leaves the old site running.
- **[Owner check]** You have opened the public address on a phone and a computer. It looks right, and typing in the search box feels quick on the phone.

### 1B.7 Try it with real people
Ask 3 to 5 California business owners to find a grant while you watch. Record what confused them in `notes.md`.

**Done when:** **[Owner check]** you agree that the most serious problems are fixed.

### 1B.8 Hide test listings
Approved by the owner on 2026-12-31, to be done after the other 1B steps. Grants.gov publishes test records that are not real opportunities. Change the daily job to leave out every listing whose agency is exactly "IV&V Test Agency" (2 on 2026-12-31: `fed-364105` and `fed-364292`).

- Match the agency name, not the word "test". Real grants use that word too, such as `fed-357434` from the National Institutes of Health.
- Remove the listings before saving, but after the safety checks count them, so the counts still match `hitCount`.
- Do not put them in the archive, so they get no "no longer listed" page.

**Done when:** tests cover a test listing, a real grant with "test" in its title, and the archive rule. After the next run on GitHub, neither test listing is on the site.

---

# Phase 2: Email alerts

**Goal:** businesses can get an email about new matching grants and approaching deadlines, without an account or password.

This phase adds the first database, because email addresses must be stored privately. The planned choice is **Cloudflare D1**, with a small Cloudflare Worker for sign-ups. Grant data can stay in JSON.

| Step | Work | Done when |
|---|---|---|
| **2.1** | Choose an email provider and confirm current free limits and costs | **[Owner check]** You have approved the provider and any cost |
| **2.2** | Sign-up form that saves the visitor's chosen filters, including California, federal or both | An address becomes active only after its confirmation link is clicked |
| **2.3** | Daily matching. Use `firstSeenOpen` for grants that have opened, and `firstSeen` for people who also want upcoming ones | Tests show that a forecast that opens triggers an alert, and no one gets the same alert twice |
| **2.4** | Deadline reminders | Reminders arrive on the correct California date |
| **2.5** | Unsubscribe, data deletion and privacy policy | One click unsubscribes, and deletion removes the address |
| **2.6** | Protection against spam sign-ups | Repeated automated sign-ups are blocked |

New subscribers get only grants that appear after they sign up, not the whole list. Never put email addresses in the repository, logs or `notes.md`.

Sending email normally needs a domain name you own. Check US commercial email rules before launch.

---

# Phase 3: Application checker

**Goal:** a "Check my application" button on each grant page that catches common mistakes before submission.

It uses fixed rules, not AI, and **files never leave the visitor's computer**.

1. The visitor reads the official guidelines and enters the limits: pages, words, maximum budget and required attachments. The award maximum is filled in when we have it.
2. They choose their draft (`.docx` or `.pdf`) and budget (`.xlsx` or `.csv`).
3. The browser checks the files and lists each result as **Pass**, **Problem** or **Could not check**.

| Step | Work | Done when |
|---|---|---|
| **3.1** | Choose libraries for reading the files | **[Owner check]** You have approved them |
| **3.2** | Form for entering limits, plus an attachment tick list | Entries are kept in the browser for each grant |
| **3.3** | Word and page counts | Results match a set of sample documents |
| **3.4** | Budget checks: line items add up, and the total is within the limit | Correct and deliberately wrong sample budgets give the right results |
| **3.5** | Compare dollar amounts in the draft with the budget | Differences are shown as "please check", not as errors |
| **3.6** | Results page and privacy message | Browser network tools confirm that no file is uploaded |

**Known limits:** a `.docx` file has no reliable page count until it is laid out, so ask for a PDF to check pages. Scanned PDFs contain no readable text and must show "Could not check". A clean result never means an application is complete or will be accepted, and the page must say so.

---

## Risks

| Risk | Response |
|---|---|
| **Few grants suit ordinary local businesses.** This is the biggest risk. Only 8 of the 459 open federal grants are exclusively for businesses. Of the 388 that list small businesses, 378 are also open to universities. California has 26 active listings | Open on the California tab, say plainly what is included, and add more California sources (see below) |
| A government API changes or goes down | Safety checks, last good data, failure notifications and fixture tests |
| Official data is wrong or incomplete | Show "not listed", link to the official page and never guess |
| Work is lost when switching AI agents | `notes.md` rules, small steps and frequent commits |
| An agent drifts off task, or the project grows too large | "Stay on task" rules, one step per session, and new ideas parked in `notes.md` |

## Ideas for later, not planned

**Recommended first, soon after launch: more California sources**, such as city, county and utility programs. This would do more for the site's usefulness than any new feature. Each new source needs the owner's approval.

Others: private and foundation grants, limits already filled in for California grants in the application checker, a Spanish version, calendar reminders, and other states.

## What the owner needs to do

- [ ] Create a GitHub account and repository (before 1A.6)
- [ ] Turn on GitHub notifications for failed workflows (before 1A.6)
- [ ] Change the schedule to `23 13 * * *` in `.github/workflows/daily.yml` on GitHub, from your own account (1A.6)
- [ ] Start the daily job by hand every day or two until the schedule works (1A.6)
- [ ] Give your design preferences (before 1B.2)
- [ ] Create a free Cloudflare account and add its API token to GitHub's encrypted secrets, never to a file or chat (before 1B.6)
- [ ] Choose a site name and, if wanted, buy a domain (before 1B.6)
- [ ] Find 3 to 5 business owners to test the site (before 1B.7)
- [ ] Buy a domain if you have not already, and approve an email provider (Phase 2)
- [ ] Respond to each **[Owner check]** when an agent asks
