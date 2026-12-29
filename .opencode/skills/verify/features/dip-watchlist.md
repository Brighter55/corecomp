# Dip watchlist

Dip Finder lets a visitor keep a per-browser watchlist of tickers, see how far each sits from its 50-day and 200-day moving average, and switch the moving-average window without spending extra anonymous quota.

## Sub-features

- `dip-watchlist-add` finds a symbol through the ticker search and adds it to the browser watchlist.
- `dip-watchlist-persist` stores the watchlist in `localStorage["corecomp_dip_watchlist"]` so it survives a reload.
- `dip-watchlist-remove` removes a symbol and leaves the empty watchlist state after reload.
- `dip-watchlist-search-miss` rejects an unknown ticker without a request.
- `dip-sma-toggle` switches between `50 DAY SMA` and `200 DAY SMA` using the already-fetched response.
- `dip-quota` stops anonymous visitors after five unique symbols while signed-in users stay unlimited.

## How to get to it (user POV)

- Open `/dip` signed in or signed out (no sign-in is required to try it).
- Use the `Search ticker` textbox in the watchlist sidebar to add symbols; use the remove button on a watchlist row to drop one.
- Use the `50 DAY SMA` / `200 DAY SMA` radio controls above the chart to compare trends.

## Driving it with control.mjs

Preconditions:

- `node .opencode/skills/verify/control.mjs launch` has completed and `doctor` passes.
- `e2e_prepare` seeded the symbol table used by the ticker search.

- **Start with an empty anonymous watchlist.** Open `/dip` in a logged-out browser context. Run `node .opencode/skills/verify/control.mjs drive .opencode/skills/verify/journeys/dip-watchlist.mjs`. The journey uses `newPage({ authenticated: false })` with a fresh anonymous session id, waits for `dip-empty` to contain `Add a ticker to your watchlist`, then captures `01-empty.png`.
- **Add a ticker.** Fill `Search ticker` with `AAPL` and choose the `AAPL` option after the debounce. The journey expects the `Remove AAPL from watchlist` button, waits for `dip-loading` to be hidden, and captures `02-added.png`.
- **Prove persistence.** Reload `/dip`. The journey expects the remove button to remain and `corecomp_dip_watchlist` to parse as `["AAPL"]`.
- **Remove and prove cleanup.** Choose `Remove AAPL from watchlist`. The journey expects `dip-empty` before and after a reload, the stored value to become `[]`, and captures `03-removed.png`.
- **Check moving-average switching separately if needed.** Use the `50 DAY SMA` and `200 DAY SMA` radio controls on a non-empty watchlist; the heading switches between `Price vs 50d SMA` and `Price vs 200d SMA` with no additional `/pages/dip` POST.

`result.json`, ARIA snapshots, and screenshots land in `.audit/verify/artifacts/<runId>/dip-watchlist-<timestamp>/`.

## Gotchas

- Ticker search is debounced (about 300 ms) against `/pages/symbol-search`; wait for the `AAPL` option rather than asserting immediately after typing.
- The watchlist is localStorage state, not server state. A fresh browser context starts empty, so reload persistence must be checked in the same context; use `newPage({ authenticated: false, localStorage: { corecomp_dip_watchlist: "[\"AAPL\"]" } })` when a journey needs a pre-populated list.
- Anonymous page loads legitimately produce 401 responses from `/accounts/me`; check `result.json` for page errors rather than treating those console messages as feature failures.
- Do not use the same anonymous session id across unrelated quota checks; the quota is tracked per `X-Anonymous-Session` in Redis.
- The seeded symbol table is required for search; if no option appears after typing `AAPL`, run `launch` again (or doctor) to reseed.
