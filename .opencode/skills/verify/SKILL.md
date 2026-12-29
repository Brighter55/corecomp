---
name: verify
description: Drive the real CoreComp web app in an isolated MOCK=True stack and capture proof. Use when verifying a Portfolio, Dip, Overview, or auth/quota change in a browser, or when a task asks to prove behavior rather than rely on unit tests.
---

# Verify CoreComp

CoreComp is a browser app (React 19 + Vite SPA) talking to a Django 5.2 REST API. This skill launches an isolated copy of that real stack on `MOCK=True` fixtures, drives Chromium with Playwright, and writes screenshots, ARIA snapshots, and a JSON result under `.audit/verify/artifacts/`.

Read this before driving the app. The feature map lives in [`features/README.md`](./features/README.md) and is the maintained source of user-facing journeys.

## Launch

Run from the repository root (`C:\Users\meanp\Desktop\VSCODE\corecomp`):

```powershell
node .opencode/skills/verify/control.mjs launch
```

The command:

- Ensures Redis is reachable on `localhost:6379` (runs `docker compose up -d` in `server/` if it is down). Postgres `postgresql-x64-17` must already be running on `localhost:5432`.
- Refuses to touch ports `8010` (Django API) or `4183` (Vite preview) if another process owns them.
- Builds the SPA into `client/dist-verify` with `VITE_BACKEND_BASE_URL=http://localhost:8010`.
- Runs `manage.py e2e_prepare` with `MOCK=True` on Redis DB 3, which migrates, flushes that DB, and seeds the `Symbol` table.
- Seeds a dedicated signed-in account `verify@corecomp.test` with two portfolio transactions (IBM and AAPL) and no splits.
- Starts Django on `http://localhost:8010` and the built SPA on `http://localhost:4183`.

It is ready when it prints `Verification stack ready` and both origins return HTTP 200. The stack is isolated from the developer's live servers on `8000`/`5173`, uses no WiseSheets quota, and never sends email or real Google OAuth traffic.

The working state file is `.audit/verify/run.json`; logs are in `.audit/verify/artifacts/<runId>/logs/`. Launching again while a healthy run exists is a no-op; a stale state is cleaned up first.

Teardown:

```powershell
node .opencode/skills/verify/control.mjs cleanup
```

## Doctor

Run this before driving and whenever a port, cookie, or seed looks wrong:

```powershell
node .opencode/skills/verify/control.mjs doctor
```

It is read-only. It verifies the recorded backend and frontend PIDs are alive and still run `runserver ... 8010` / `vite preview ... 4183`, both HTTP health checks return 200, Redis is reachable, and `verify@corecomp.test` has at least two seeded transactions. A non-zero exit means do not drive until the failed check is fixed.

## Drive

Paths in this section are relative to the repository root. Every journey runs through the same command:

```powershell
node .opencode/skills/verify/control.mjs drive .opencode/skills/verify/journeys/<journey>.mjs
```

The driver checks health first, mints a fresh 15-minute JWT cookie for `verify@corecomp.test`, opens a clean Chromium context with `access_token` and `csrftoken` cookies for `localhost`, and runs the journey. `newPage({ authenticated: false, localStorage: {...} })` gives a logged-out context for anonymous pages or browser-storage preconditions. Set `VERIFY_HEADED=1` to watch the browser.

Bundled journeys:

| Journey | Feature |
|---|---|
| `journeys/portfolio-stealth.mjs` | Portfolio stealth mode toggling, masking, persistence, and restore |
| `journeys/portfolio-transaction.mjs` | Add a trade, confirm the ledger row, remove it |
| `journeys/dip-watchlist.mjs` | Anonymous Dip watchlist add, reload persistence, removal |
| `journeys/symbol-overview.mjs` | `/overview/IBM` hero, statements, and period switch |

To verify a path no bundle covers, write a journey module that default-exports an async function. It receives `page` (authenticated), `newPage`, `browser`, `expect` (Playwright's), `shoot`, `snapshot`, `artifacts`, `baseURL`, `apiOrigin`, and `email`. Use user-facing selectors (ARIA roles and names first), assert an observable result after each action, and prefer a reload or second view for persistence. Example skeleton:

```js
export default async function run({ page, expect, shoot, snapshot }) {
  await page.goto("/portfolio");
  await expect(page.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();
  const toggle = page.getByRole("button", { name: "Hide money amounts" });
  await expect(toggle).toBeVisible();
  await shoot("01-before");
  await toggle.click();
  await expect(page.locator(".head-total-amount")).toHaveText("$••••••");
  await snapshot("02-after-aria");
  await shoot("02-after");
}
```

Stable handles in this repo: `Add to portfolio` button and `New trade` menu item for portfolio actions; `Hide money amounts` / `Show money amounts` for stealth; `.head-total-amount` for the headline total; `Search ticker` textbox and `Remove <SYM> from watchlist` buttons on `/dip`; `Loading company name...` disappears and `Revenue` (with `exact: true`) headings on `/overview/IBM`. Native dialogs are positioned in the top layer and are addressed by role `dialog` with the accessible heading name.

First-time machine setup for Chromium: `cd client && npm run e2e:install`.

## Evidence

A proof run writes every artifact to:

```text
.audit/verify/artifacts/<runId>/<journey>-<timestamp>/
```

That folder receives full-page PNGs from `shoot`, ARIA trees from `snapshot`, and `result.json` with the journey result, page errors, console errors, and artifact paths. `result.json` is written even when the journey fails, alongside a `failure.png` screenshot.

Proof standards:

- Drive the real built SPA against the real Django API on `MOCK=True`. The only mock is the external data-provider boundary, which already ships as `MockFinancialDataService` and uses no network.
- Capture the action and the resulting state. For stealth, include a visible screenshot, a hidden screenshot, a reload screenshot proving persistence, and a restored screenshot. For mutations, show the new row or changed summary and the returned storage/DB state.
- Persistence claims need a real `page.reload()` or a second context reading storage. A single on-screen state change is not proof of persistence.
- Side effects must be observed, not assumed: read `localStorage` where the feature uses it, check the rendered ledger after a POST, and let the journey clean up any trade it adds.
- Do not substitute internal setters, unit tests, or a route stub for a user path unless the feature explicitly covers an error boundary.

## Cleanup

```powershell
node .opencode/skills/verify/control.mjs cleanup
```

Cleanup stops only the PIDs recorded in `.audit/verify/run.json` after checking their command lines still match this verification stack. It never kills by process name. It removes the state file, clears the verification account and its transactions/splits, and removes `client/dist-verify`. It keeps `.audit/verify/artifacts/` intact, including the proof from a failed run. The seeded `Symbol` rows and Redis DB 3 are left for the next launch to reuse (the next launch flushes DB 3).

Scratch and verification logs live under `.audit/`, which is gitignored. Product documentation lives in `docs/`.

## Helpers

- `node .opencode/skills/verify/control.mjs launch` starts the isolated stack.
- `node .opencode/skills/verify/control.mjs doctor` checks whether the recorded stack is worth driving.
- `node .opencode/skills/verify/control.mjs drive <journey.mjs>` runs one Playwright journey and writes artifacts.
- `node .opencode/skills/verify/control.mjs cleanup` stops the stack and restores the verification account.
- `python .opencode/skills/verify/seed_portfolio.py --reset --email verify@corecomp.test` seeds the account (requires `MOCK=True` and `AUTH_COOKIE_SECURE=False`).
- `python .opencode/skills/verify/seed_portfolio.py --check --email verify@corecomp.test` reads the seeded row counts without mutating anything.
- `python .opencode/skills/verify/seed_portfolio.py --clear --email verify@corecomp.test` deletes the verification account and cascaded portfolio rows.

Default database is `postgresql://corecomp:corecomp@localhost:5432/corecomp`, default Redis is `redis://localhost:6379/3`, and ports are `8010`/`4183`. Override with `CORECOMP_VERIFY_DATABASE_URL`, `CORECOMP_VERIFY_REDIS_URL`, or `CORECOMP_PYTHON` only when the local defaults are unavailable.

Maintain the map with `/maintain-verification-skill` when user-facing behavior changes.
