# MAC Cleaning Website Codex Instructions

## Project Identity

- This repo is the active MAC Cleaning public website and static admin asset source.
- Canonical local path: `/Users/michaelcarbon/Projects/MAC Cleaning/Code/maccleaning-website`.
- GitHub remote: `https://github.com/bizzybee90/mac-cleaning-website`.
- Business workspace root: `/Users/michaelcarbon/Projects/MAC Cleaning`.
- The old Desktop workspace location has been retired and should not be treated as canonical.

## Business Context

Use the `mac-cleaning-context` skill for MAC Cleaning work. MAC Cleaning Limited is a Luton-based
window cleaning and exterior cleaning business. Customer-facing work should be calm, specific,
local, trustworthy, and operationally truthful.

Core public details:

- Website: `maccleaning.uk`
- Phone: `01582 858 588`
- Email: `hello@maccleaning.uk`
- Services: window cleaning, gutter clearing, fascia/soffit cleaning, conservatory roof cleaning

## Runtime Boundaries

- Public/static website source lives in this repo.
- Platform/API Worker work lives in `/Users/michaelcarbon/Projects/MAC Cleaning/Code/maccleaning-platform`.
- Legacy/reference site material lives in `/Users/michaelcarbon/Projects/MAC Cleaning/Code/maccleaning-site`.
- Do not deploy Cloudflare, run live quote/customer POSTs, mutate Supabase, n8n, Stripe, Squeegee,
  GoCardless, or send customer/provider messages unless Michael explicitly approves that exact action.

## Start Of Task Protocol

Run these first from this repo root:

```sh
pwd
git branch --show-current
git status --short
git diff --stat
```

Then read `docs/AI_STATUS.md` and `docs/current-task.md` if present and inspect the relevant files directly before editing.
Preserve unrelated dirty files. Do not load `docs/archive/` logs into live context unless investigating history.

## Current Known Dirty Items

As of 2026-05-31, preserve these pre-existing local items unless the task explicitly targets them:

- `admin/index.html`
- `.superpowers/`
- `supabase/.temp/`

## End Of Task Protocol

- Run checks appropriate to the files changed.
- Run `git status --short`.
- Update `docs/AI_STATUS.md` after meaningful file changes with **actual** verification results, branch/PR/commit, blockers, and owner decisions needed.
- Keep `docs/current-task.md` as the bounded ChatGPT → Cursor brief (do not turn it into an append-only log).
- Do not automatically start the next milestone.
