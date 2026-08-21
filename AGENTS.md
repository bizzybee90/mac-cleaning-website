# AGENTS.md

## Cursor Cloud specific instructions

This repository is a **static Cloudflare Pages site** for "MAC Cleaning" (a UK window / exterior
cleaning business). There is **no `package.json`, no build step, and no bundler** — the HTML, CSS and
JS in the repo root are served as-is. Key pieces:

- Marketing pages: root `*.html`, `locations/`, `services/`, `blog/`.
- Client-side JS: `js/main.js` (public quote engine) and `js/customer-exterior.js`
  (existing-customer exterior campaign quote form). These are UMD-style modules that run in the
  browser **and** export via `module.exports` for Node tests.
- Admin dashboard: `admin/index.html`, gated by Cloudflare Pages Function `functions/_middleware.js`
  (HTTP Basic auth). It reads `ADMIN_USERNAME` / `ADMIN_PASSWORD` from the environment and fails
  closed (503) when they are unset.
- Backend: **remote** Supabase. The URL and anon key are hard-coded in `admin/index.html` and point
  at a live project — there is no local Supabase stack to run. `supabase/migrations/` and
  `supabase-schema.sql` are reference SQL only.
- Cloudflare Pages config lives in `_headers` and `_redirects` (security headers, admin caching, and
  URL redirects).

### Running the site (dev server)

Use Cloudflare's `wrangler pages dev`, which mirrors production (Functions middleware, `_headers`,
`_redirects`). `wrangler` is not committed as a dependency; run it via `npx` (the update script
pre-caches it so this is fast and non-interactive):

```bash
npx --yes wrangler@4 pages dev . --port 8788 \
  --binding ADMIN_USERNAME=owner --binding ADMIN_PASSWORD=devpass --ip 127.0.0.1
```

Then the site is at `http://127.0.0.1:8788/`. Notes / gotchas:

- Always pass `--yes` to `npx` — without it, `npx` blocks on an interactive "Ok to proceed?" prompt.
- The `--binding` flags are what make `/admin/` reachable. Without admin creds the middleware returns
  503 (not configured); with them, `/admin/` returns 401 until you send the right Basic-auth header.
  These are throwaway local values, **not** production secrets.
- Do **not** run `npm config set prefix ...` / `npm install -g` here: the login shell uses an
  nvm-managed Node, and a global npm `prefix` conflicts with nvm and prints warnings. The `npx`
  approach above avoids that entirely.
- A plain static server (e.g. `python3 -m http.server`) also serves the pages, but it will **not**
  run the admin middleware, `_headers`, or `_redirects`. Prefer `wrangler pages dev` for anything
  touching `/admin`, redirects, or headers.

### Tests

Tests use the built-in Node test runner (no framework, no install needed):

```bash
node --test "tests/*.test.mjs"
```

- `tests/customer-exterior-pricing.test.mjs` uses `node:test` and asserts the pricing engine in
  `js/customer-exterior.js`.
- `tests/admin-auth-middleware.test.mjs` uses a small custom harness (plain `console.log` "ok -"
  lines) and exits non-zero on failure; it validates `functions/_middleware.js`.

### Lint / build

There is no linter config and no build step in this repo. "Build" for Cloudflare Pages is just
publishing the static files as-is, so there is nothing to compile locally.
