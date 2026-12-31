# Project instructions

Read `plan.md` and `notes.md` in full first. Check git status, history, code and
tests against the notes. Correct stale notes from the code. If the plan and
notes disagree, stop, quote both passages and ask the owner before editing.

## Stay inside the project folder

- Work only in `grant`. Ask every time before accessing anything outside it.
  Explain exactly what you need, why and whether you will change it. Wait for
  permission. If you leave by accident, stop, tell the owner exactly what you
  accessed and record it in `notes.md`.
- Keep installs, caches, temporary files and test browsers in this project and
  out of git. Use `PLAYWRIGHT_BROWSERS_PATH=0` for Playwright installs and runs.
  No global installs, sudo or global git, shell or system changes without permission.
- Use only the two grant sources, their public pages, the npm registry and
  official documentation. Ask before using other services, the first GitHub
  push or the first Cloudflare deployment. Never send owner files or personal
  information without permission. Keep secrets out of code, notes and git.

## Stay on task

- Do only the single step in “Next step” unless the owner names another.
  Before edits, state the step, expected files and “Done when” checks.
- Limit changes to that work, its tests, bugs it caused or that block it,
  and `notes.md`. Record small reversible choices and reasons there. Park
  unrelated ideas in one line each. No later steps, unrelated cleanup, extra
  features or documents, or changes to the plan, decisions, grant format or
  checks without approval.
- Use only libraries approved under “Technology” in `plan.md`. Ask before
  adding others and explain why approved options are insufficient.
- Never weaken or skip tests, invent data or claim unverified results.
  Only the owner can confirm an owner check. List its links and one-line
  summaries under “Waiting on owner” and leave the step unfinished.
- Stop when checks pass, the owner says stop, a decision or approval blocks
  progress, a problem survives three different fixes, scope expands, unrelated
  tests regress, the documents conflict, or outside access, an unapproved
  library or service, or any cost is needed.
- Keep `notes.md` current, including surprises and unfinished work. Before
  every commit read the full diff, remove only your own unrelated edits and
  run `npm run check`. Commit passing work together with the notes. If checks
  fail, leave work uncommitted and record it. Report the step status, real
  check results, changed files and any owner needs, then wait.

## Git rules

- Run `git pull --rebase` before every push.
- From 1A.6 onward, never edit or commit `data/grants.json` or
  `data/archive.json` yourself. Only the daily job changes them. For a format
  change, run the job from GitHub to rebuild them.
