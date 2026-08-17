# MAC Cleaning Website Current Task

Updated: 2026-06-01

## Local Workspace Consolidation

- Canonical business workspace root is now `/Users/michaelcarbon/Projects/MAC Cleaning`.
- This website repo lives at
  `/Users/michaelcarbon/Projects/MAC Cleaning/Code/maccleaning-website`.
- The old Desktop workspace location has been retired. Use the Projects path above.
- Use this repo as the Codex project target when cloud/worktree lanes are needed for the MAC
  Cleaning website.
- New project handoff for cloud/worktree lanes:
  `docs/new-codex-project-handoff.md`.

## Current Repo State

- Branch: `main`
- Last verified HEAD during consolidation: `44387cb545c09562a3eb8c5a42889d3050ca604a`
- GitHub remote: `https://github.com/bizzybee90/mac-cleaning-website`
- Known preserved dirty items:
  - `admin/index.html`
  - `.superpowers/`
  - `supabase/.temp/`

## Operating Notes

- Platform/API Worker work belongs in
  `/Users/michaelcarbon/Projects/MAC Cleaning/Code/maccleaning-platform`.
- Legacy/static comparison material belongs in
  `/Users/michaelcarbon/Projects/MAC Cleaning/Code/maccleaning-site`.
- Do not deploy, run live quote/customer POSTs, mutate Supabase/n8n/Stripe/Squeegee/GoCardless, or
  send customer/provider messages without explicit approval for that exact action.

## Next Sensible Step

Create or use a Codex project named `MAC Cleaning Website` that points at this repo root, then use
that project for future cloud/worktree lanes.

## 2026-06-01 Quote Form CodeRabbit Review

- Ran CodeRabbit against a temporary quote-form snapshot because the CLI is diff-based and the
  live quote files had no current git diff.
- CodeRabbit raised quote-flow issues around stale n8n webhook assumptions, unsubscribe links,
  CSP allowances, and a one-off connector pricing edge case.
- Verified `js/main.js` syntax with `node --check`; CodeRabbit's PRICING syntax warning was a
  false positive against the real file.
- Verified quote regression/connector tests with `node --test tests/public-quote-regression.test.mjs
  tests/bizzybee-quote-connector.test.mjs`; all 20 tests passed.
- Most urgent likely live issue: public quote form and older follow-up templates still reference
  `/webhook/...` and `bizzybee.app.n8n.cloud` routes even though n8n workflows are no longer active.

## 2026-06-01 Quote Form Fix Pass

- Implemented the approved website + platform fix plan across the active website repo and the
  platform Worker repo.
- Website quote forms now use canonical platform API paths:
  - `/api/quotes/start`
  - `/api/quotes/complete`
  - `/api/payments/stripe/session`
- Removed the stale `bizzybee.app.n8n.cloud` dependency from the public website CSP and legacy email
  templates covered by this pass.
- Updated legacy static follow-up templates to use a platform-provided `{{ unsubscribe_url }}` rather
  than hardcoded n8n unsubscribe links.
- Added the missing small detached one-off gutter/fascia price band:
  - gutter clearing: `detached_1-2` = £125
  - fascia/soffit cleaning: `detached_1-2` = £130
- Admin dashboard fixes covered:
  - email engagement panel reads normalized email event data;
  - latest activity includes lead events;
  - follow-up stats dedupe sent emails by Resend ID.
- Platform Worker fixes covered:
  - `/unsubscribe*` routes added for `maccleaning.uk` and `www.maccleaning.uk`;
  - Resend follow-up emails now assert encoded `maccleaning.uk/unsubscribe` links;
  - quote failure owner-alert labels now refer to `/api/quotes/start` and `/api/quotes/complete`;
  - embedded live main script regenerated from the updated website `js/main.js`.
- Verification passed:
  - `node --check js/main.js`
  - `node --check js/customer-exterior.js`
  - `node --test tests/public-quote-regression.test.mjs tests/bizzybee-quote-connector.test.mjs tests/customer-exterior-pricing.test.mjs` passed 42/42
  - platform `npm run check`
  - platform `npm test` passed 52/52
- In-app Browser local QA passed against `http://127.0.0.1:4176/`:
  - public quote form rendered and posted to `/api/quotes/start`, failing closed on the local static
    server as expected;
  - customer exterior quote page rendered a small detached one-off gutter + fascia total of £255
    (£125 + £130).
- No deploys, live quote/customer POSTs, Supabase/n8n/Stripe/Squeegee/GoCardless mutations, or
  customer/provider messages were performed.
- Follow-up CodeRabbit review was authorized and completed:
  - website review raised 5 issues, all patched locally;
  - platform review raised 0 issues;
  - website follow-up review raised 0 issues after the patches.

## 2026-06-01 Deployment And Production Smoke

- Deployment was explicitly approved and completed after the local fix pass.
- Deployed platform Worker `maccleaning-platform`:
  - final version ID: `066a195f-528a-46af-b622-ba86a473aa58`;
  - quote routes remain on `/api/quotes/start` and `/api/quotes/complete`;
  - unsubscribe route patterns were corrected to exact `/unsubscribe` routes after a smoke check
    found `/unsubscribe*` intercepted `/unsubscribed`.
- Removed stale Cloudflare wildcard routes:
  - `maccleaning.uk/unsubscribe*`
  - `www.maccleaning.uk/unsubscribe*`
- Deployed updated public script asset Worker `maccleaning-mainjs-asset`:
  - version ID: `5f2ea303-f578-40d1-930b-d04183039f7b`;
  - live `/js/main.js` hash matched local
    `984b7f80261526179e94f6cd9dc8602e2a9a14489d2a3b9523822febf384e5df`.
- Deployed updated static website assets Worker `mac-cleaning-website`:
  - version ID: `869e13db-0da4-47ea-be0e-60ba30a7ce76`;
  - live `/js/customer-exterior.js` hash matched local
    `839d8452834bb2e715b60b7224586b729bc5549c627b949dc331a8a166082e55`.
- Safe production checks passed:
  - `https://maccleaning.uk/` returned 200 and no longer exposes the stale n8n CSP dependency;
  - `https://maccleaning.uk/customer-exterior-cleaning/` returned 200;
  - `https://maccleaning.uk/admin/` returned 200 with `Cache-Control: no-store` and
    `X-Robots-Tag: noindex,nofollow`;
  - unauthenticated `https://maccleaning.uk/api/admin/leads` returned 401;
  - `https://maccleaning.uk/unsubscribed` returned 200 after the stale wildcard route cleanup.
- Approved live quote smoke passed:
  - public `POST /api/quotes/start` returned 200;
  - public `POST /api/quotes/complete` returned 200;
  - test lead `75a7c382-7491-4d79-ab0d-c9950f1a1b2d` was marked `dead` immediately after the test;
  - final lead state: `dead`, regular quote, total £19, `last_error` null;
  - observed events: `quote.start`, `quote.complete`, `quote.start_notification_sent`,
    `quote.notifications_sent`, and `lead.status_changed`.

## 2026-06-01 Quote Smoke Cleanup And Automation

- Michael explicitly approved deleting safe MAC Cleaning smoke/test quote records and creating a
  twice-weekly quote-form smoke automation.
- Added platform helper script:
  `/Users/michaelcarbon/Projects/MAC Cleaning/Code/maccleaning-platform/scripts/live-quote-smoke.mjs`.
- Added platform npm aliases:
  - `npm run smoke:quote:live`
  - `npm run smoke:quote:purge-tests`
- Deleted the clearly marked previous smoke lead `75a7c382-7491-4d79-ab0d-c9950f1a1b2d` and its 5
  related lead events.
- Verified the cleanup finder returned 0 safe smoke/test candidates afterwards.
- Ran the reusable live smoke helper once:
  - created synthetic lead `247df949-3e50-46fb-a6f8-ad6b95b59605`;
  - `POST /api/quotes/start` returned 200;
  - `POST /api/quotes/complete` returned 200;
  - observed `quote.start`, `quote.complete`, `quote.start_notification_sent`, and
    `quote.notifications_sent`;
  - hard-deleted that synthetic lead and its 4 related lead events;
  - verified the cleanup finder still returned 0 safe smoke/test candidates.
- Created active Codex automation `mac-quote-form-smoke`, scheduled twice weekly on Monday and
  Thursday mornings, to run the live smoke helper with hard-delete cleanup and report PASS/FAIL.
- Verification passed after adding the helper:
  - `node --check scripts/live-quote-smoke.mjs`
  - `npm run check` in `maccleaning-platform`
  - `git diff --check` in both website and platform repos

## 2026-07-09 Quote Smoke Failure Triage

- Scheduled automation `mac-quote-form-smoke` failed on Thursday 2026-07-09 at
  `2026-07-09T07:32:20.669Z`.
- The live smoke reached `POST /api/quotes/start`, which returned HTTP 500; `POST
  /api/quotes/complete` was not reached.
- The owner alert reported the platform Worker failed during Supabase
  `GET leads?select=*&email=eq.hello+mac-quote-smoke-...&order=updated_at.desc&limit=10` with HTTP
  530 and Cloudflare error code 1016.
- Code inspection maps that Supabase call to the platform Worker lead lookup path before lead
  creation, so no synthetic lead ID was returned and no cleanup was required.
- Automation memory also reports cleanup mode `delete` remained ok with no residual lead ID.
- Likely next check: inspect the deployed `maccleaning-platform` Worker `SUPABASE_URL`/Supabase
  project DNS reachability, because Cloudflare 1016 indicates an origin hostname resolution failure.
- No deploys, live quote POST retries, Supabase mutations, or customer/provider messages were
  performed during this triage.

## 2026-07-09 Quote Smoke Follow-Up

- Supabase connector logs for project `efzcbnvkvyfnmoykeyue` showed the canonical Supabase REST host
  returning HTTP 200 for recent `leads` and `lead_events` reads, so the Supabase project itself was
  reachable during later checks.
- Cloudflare/Wrangler live inspection was blocked locally:
  - Wrangler 4.105.0 is available from the npm cache, but the saved OAuth session is expired and
    cannot refresh non-interactively;
  - no `CLOUDFLARE_API_TOKEN` is exported in the shell;
  - the local Doppler service token is no longer accepted;
  - 1Password CLI cannot connect to the desktop app from this session.
- Patched the platform Worker locally so `startQuote()` no longer fails immediately if the reusable
  partial-lead lookup by email fails; it logs `quote_start_reuse_lookup_failed` and attempts to create
  a fresh partial lead.
- Added a regression test covering a failed reusable-lead lookup followed by successful fresh lead
  creation.
- Platform verification passed:
  - `node --test tests/supabase-service.test.ts`
  - `npm run check`
  - `npm test` passed 53/53
- `npm ci` was run in `maccleaning-platform` to restore missing local dependencies; npm reported 4
  audit findings (1 moderate, 3 high), not auto-fixed during this incident pass.
- No deploys, live quote POST retries, Supabase mutations, or customer/provider messages were
  performed. Production still needs Cloudflare credential access to inspect/fix live Worker
  `SUPABASE_URL` and deploy/verify the local hardening patch if approved.

## 2026-07-09 Credential Tooling Follow-Up

- Updated platform credential-loading scripts so Doppler service-token usage passes `--token` as a
  global Doppler flag before the command, matching this CLI's help output.
- Made deploy/inspection Doppler loading tolerant of stale local Doppler credentials; scripts now
  warn and continue with shell/local environment, so a valid `CLOUDFLARE_API_TOKEN` can unblock live
  Cloudflare work even while Doppler remains unavailable.
- Added read-only platform helper `npm run inspect:worker`:
  - fetches deployed `maccleaning-platform` Worker settings and secret names via Cloudflare API;
  - prints safe values such as `SUPABASE_URL`;
  - redacts secret/token/key/password-like bindings and all secret values.
- Verified locally:
  - `node --check scripts/inspect-worker-env.mjs scripts/deploy-worker-api.mjs scripts/deploy-worker.mjs scripts/live-quote-smoke.mjs`
  - `npm run check`
  - `npm test` passed 53/53
  - `npm run inspect:worker` currently fails safely after warning that Doppler is unavailable,
    because no `CLOUDFLARE_API_TOKEN` is exported in this shell.
- No deploys, live quote POST retries, Supabase mutations, or customer/provider messages were
  performed.

## 2026-07-09 Blocked-State Recheck

- Rechecked local shell environment: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and
  `DOPPLER_TOKEN` are not exported.
- Re-ran `npm run inspect:worker` from `maccleaning-platform`; it still fails safely at missing
  `CLOUDFLARE_API_TOKEN` after warning that the local Doppler token cannot be used.
- Remaining production requirements are blocked on restored Cloudflare access:
  - inspect the deployed `maccleaning-platform` Worker `SUPABASE_URL`;
  - fix live Worker configuration if needed;
  - deploy the verified platform patch if approved;
  - run the approved live quote smoke with cleanup to verify `/api/quotes/start` and
    `/api/quotes/complete`.
- No deploys, live quote POST retries, Supabase mutations, or customer/provider messages were
  performed.

## 2026-07-09 Cloudflare Reconnection

- Michael asked to try connecting Cloudflare again.
- Ran `wrangler login`; browser OAuth completed successfully.
- Verified Wrangler auth with a read-only `wrangler whoami` call:
  - account email: `michael.carbon@icloud.com`
  - account ID: `6744df6381f7a39cdf139f0f588950c8`
- Updated `npm run inspect:worker` to fall back to the local Wrangler OAuth token when
  `CLOUDFLARE_API_TOKEN` is not exported.
- Ran read-only `npm run inspect:worker` successfully against deployed Worker
  `maccleaning-platform`.
- Deployed Worker inspection showed:
  - `SUPABASE_URL` is correctly set to `https://efzcbnvkvyfnmoykeyue.supabase.co`;
  - `SUPABASE_SERVICE_ROLE_KEY` is present as a redacted secret;
  - expected Resend, Stripe, GoCardless, admin, and BizzyBee secrets/bindings are present.
- Re-ran verification after the inspector change:
  - `node --check scripts/inspect-worker-env.mjs`
  - `npm run check`
  - `npm test` passed 53/53
- Supabase connector API logs continued to show HTTP 200 responses for the canonical project REST
  host.
- Attempted to request approval for `npm run deploy`, but the safety reviewer rejected it because
  the user had approved reconnecting Cloudflare, not an exact production deployment.
- No deploys, live quote POST retries, Supabase mutations, or customer/provider messages were
  performed.

## 2026-07-09 Approved Worker Deploy And Live Smoke

- Michael explicitly approved deploying the current `maccleaning-platform` Worker to Cloudflare and
  running the live quote smoke with cleanup.
- Pre-deploy verification passed in `maccleaning-platform`:
  - `npm run check`
  - `npm test` passed 53/53
  - `git diff --check`
  - read-only `npm run inspect:worker`
- Deployed Worker `maccleaning-platform` successfully:
  - version ID: `320556ea-2699-421d-bf6d-2d256d9a50ca`
  - deployed routes include `maccleaning.uk/api/*` and `www.maccleaning.uk/api/*`
- Post-deploy read-only Worker inspection still showed:
  - `SUPABASE_URL=https://efzcbnvkvyfnmoykeyue.supabase.co`
  - `SUPABASE_SERVICE_ROLE_KEY` present as a redacted secret
- Approved post-deploy live quote smoke still failed:
  - timestamp: `2026-07-09T09:35:02.331Z`
  - `POST /api/quotes/start` returned HTTP 500
  - no lead ID was returned, so cleanup had no synthetic record to delete
- Cloudflare tail during diagnostic smoke retries showed the deployed hardening patch is active:
  - `quote_start_reuse_lookup_failed`
  - then `Supabase POST leads?select=* failed (530): error code: 1016`
- Additional approved diagnostic live smokes at `2026-07-09T09:37:51.708Z` and
  `2026-07-09T09:38:39.673Z` failed the same way, before lead creation, with cleanup reporting
  `ok: true`.
- DNS checks confirmed the configured Supabase hostname is currently not resolvable:
  - `curl -sSI https://efzcbnvkvyfnmoykeyue.supabase.co/rest/v1/` failed with
    `Could not resolve host`
  - `dig @1.1.1.1 efzcbnvkvyfnmoykeyue.supabase.co` returned `NXDOMAIN`
  - `dig @8.8.8.8 efzcbnvkvyfnmoykeyue.supabase.co` returned `NXDOMAIN`
- Supabase connector checks:
  - project URL still reports `https://efzcbnvkvyfnmoykeyue.supabase.co`;
  - recent API logs only showed older successful reads and did not show the failing smoke attempts;
  - read-only `select now()` via the connector timed out with `Connection terminated due to
    connection timeout`.
- Supabase status page currently has an unresolved/monitoring incident named
  `Project status change failures in multiple regions`, and its updates advise contacting Supabase
  support if affected projects still cannot restart/resize or remain unavailable.
- Current conclusion: the quote API is blocked by the Supabase project hostname/database being
  unavailable externally, not by the deployed Worker code or Cloudflare route/binding configuration.
- Required next action outside this repo: restore the Supabase project in the Supabase dashboard or
  provide the replacement Supabase project URL plus service-role key, then update the Worker secret/env
  and rerun the live quote smoke with cleanup.

## 2026-07-09 Supabase Resume Follow-Up

- Michael confirmed the Supabase project had been paused due to billing/card issues and has now been
  resumed.
- Read-only checks after resume showed the project is back online:
  - `dig @1.1.1.1 +short efzcbnvkvyfnmoykeyue.supabase.co` returned Cloudflare edge IPs
  - `dig @8.8.8.8 +short efzcbnvkvyfnmoykeyue.supabase.co` returned Cloudflare edge IPs
  - `curl -sSI https://efzcbnvkvyfnmoykeyue.supabase.co/rest/v1/` returned HTTP 401 with
    `UNAUTHORIZED_MISSING_API_KEY`, which confirms REST reachability
  - Supabase connector SQL `select now()` succeeded
- Approved live smoke after DNS/database recovery still failed at `/api/quotes/start` before lead
  creation, so cleanup had no synthetic record to delete.
- Cloudflare Worker tail now shows a different current error:
  - `Supabase POST leads?select=* failed (404)`
  - PostgREST code `PGRST205`
  - message: `Could not find the table 'public.leads' in the schema cache`
- Direct read-only Supabase catalog checks confirmed the physical tables do exist:
  - `public.leads`
  - `public.lead_events`
  - `public.email_templates`
- Current likely fix: reload the Supabase/PostgREST schema cache, then rerun the live quote smoke with
  delete cleanup.
- Michael approved reloading the Supabase PostgREST schema cache and running the live quote smoke
  test with cleanup.
- Ran `select pg_notify('pgrst', 'reload schema')`; the schema-cache reload request succeeded.
- Approved live quote smoke passed after the cache reload:
  - timestamp: `2026-07-09T09:53:26.488Z`
  - synthetic lead: `3dd521e7-b976-4b73-9432-3fa308759a65`
  - `POST /api/quotes/start` returned 200
  - `POST /api/quotes/complete` returned 200
  - quote kind: `regular`
  - total: £19
  - `lastError`: null
  - observed events: `quote.start`, `quote.complete`, `quote.start_notification_sent`,
    `quote.notifications_sent`
  - cleanup mode: `delete`
  - deleted synthetic lead count: 1
  - deleted synthetic event count: 4
- Conclusion: the production quote form is healthy again. Root cause was the paused/restoring
  Supabase project, followed by a stale PostgREST schema cache after resume.
