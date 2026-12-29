# Portfolio ledger and analysis

A signed-in user can record trades and dividends, see portfolio value and performance analysis cards, inspect holdings, and remove ledger rows.

## Sub-features

- `portfolio-open` loads the Portfolio page for a signed-in user with the seeded ledger, KPI row, value and performance charts, monthly returns, holdings, and transactions table.
- `portfolio-add-trade` opens `Add to portfolio` → `New trade`, derives the total from shares × price, saves the trade, and refreshes the analysis.
- `portfolio-remove-trade` removes a transaction row from the ledger and refreshes the page.
- `portfolio-analysis-cards` keeps `Portfolio value`, `Portfolio performance`, `Dynamics of portfolio returns`, and `Holdings performance` visible for a non-empty portfolio.
- `portfolio-import` and `portfolio-splits` remain available through `Add to portfolio` as separate dialogs.

## How to get to it (user POV)

- Sign in and open `/portfolio`.
- Use the `Add to portfolio` button in the page header to choose `New trade`, `New dividend`, `New split`, or `Import a spreadsheet`.
- Use `Remove` at the end of a transaction or split row to delete it.
- Use the card menus for `View details`, `Download CSV`, and chart timeframe controls.

## Driving it with control.mjs

Preconditions:

- `node .opencode/skills/verify/control.mjs launch` has completed and `doctor` passes.
- `verify@corecomp.test` has the seeded IBM and AAPL transactions.

- **Confirm the ledger loads.** Open `/portfolio`. Run `node .opencode/skills/verify/control.mjs drive .opencode/skills/verify/journeys/portfolio-transaction.mjs`. The journey waits for the `Portfolio` heading and the `Transactions` article containing `IBM`, capturing `01-ledger-before.png`.
- **Add a trade.** Choose `Add to portfolio`, then `New trade`. The journey waits for the `Add a transaction` dialog, fills Symbol `IBM`, Shares `3`, Price `111`, expects the derived total input to read `333.00`, and chooses `Save`.
- **Confirm the ledger side effect.** After the dialog closes, the journey expects the `Transactions` table to contain exactly one row with `$333.00` and kind `BUY`, capturing `02-added.png`.
- **Remove the trade.** Choose `Remove` in that `$333.00` row. The journey expects the row to disappear while the seeded `IBM` row remains, capturing `03-removed.png`.

The journey writes `result.json`, before/after ARIA snapshots, and screenshots under `.audit/verify/artifacts/<runId>/portfolio-transaction-<timestamp>/`.

## Gotchas

- `Add to portfolio` opens a custom menu; wait for the `New trade` menuitem rather than clicking the `Add` text.
- The transaction dialog's accessible labels include a derived-total label mentioning "shares", so match `Shares` with exact matching in Playwright to avoid matching `Total in dollars (derived from shares × price)`.
- The dialog is a native `<dialog>` opened modally; after `Save` it unmounts, so wait for the dialog to disappear before querying the ledger.
- The driver seed uses `MOCK=True` synthetic price series. Exact portfolio values depend on the run date, so assert the interaction and presence of real dollar text rather than hard-coding a total.
- The journey removes the trade it created. If a run fails after saving, run `cleanup` (or `launch` again) to reset the verification account.
- Opening the portfolio without a valid auth cookie redirects to `/login`; use the default authenticated `page` from `control.mjs drive`.
