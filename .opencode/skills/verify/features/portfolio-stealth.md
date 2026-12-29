# Portfolio stealth mode

Stealth mode lets a signed-in user hide every dollar amount on the Portfolio page with one eye toggle, keep percentages and units visible, reload without exposing the amounts, and show them again.

## Sub-features

- `stealth-toggle` shows an eye button beside Total value on `/portfolio`; it is labelled `Hide money amounts` when amounts are visible and `Show money amounts` when hidden.
- `stealth-mask` replaces each displayed dollar amount with `$••••••` while keeping the sign and currency prefix (`+$••••••`, `-$••••••`) and leaving percentages, units, dates, and CSV downloads unchanged.
- `stealth-scope` applies the mask across the headline total, today change, KPI row, benchmark insight, chart series summaries and tooltips, holdings tiles, detail drawers, transaction amounts, and the add/remove analysis refresh.
- `stealth-persist` records `localStorage["corecomp-stealth"]` as `"1"` or `"0"` and restores the hidden state before the first paint on reload.

## How to get to it (user POV)

- Sign in and open `/portfolio`.
- Use the eye button in the portfolio value header beside the Total value figure.
- Reload the page to confirm the chosen state survives; return to the toggle to restore visible amounts.

## Driving it with control.mjs

Preconditions:

- `node .opencode/skills/verify/control.mjs launch` has completed and `doctor` passes.
- The seeded `verify@corecomp.test` account has two transactions.

- **Confirm visible baseline.** Open `/portfolio`. Run `node .opencode/skills/verify/control.mjs drive .opencode/skills/verify/journeys/portfolio-stealth.mjs`. The journey asserts the `Portfolio` heading, the `Portfolio value` card, a `$`-prefixed Total value, cost basis text, and the button named `Hide money amounts` with `aria-pressed="false"`, capturing `01-before.png`.
- **Hide amounts.** Choose `Hide money amounts`. The same journey expects the button to become `Show money amounts` with `aria-pressed="true"`, the headline to read `$••••••`, cost basis to read `$•••••• cost basis`, a signed profit figure to read `+$••••••`, and `corecomp-stealth` to equal `"1"`, capturing `02-hidden.png`.
- **Prove persistence.** Reload `/portfolio`. The same journey expects `Show money amounts` still pressed, the headline still `$••••••`, and the stored value still `"1"`, capturing `03-reloaded.png`.
- **Restore amounts.** Choose `Show money amounts`. The same journey expects `Hide money amounts` with `aria-pressed="false"`, the original Total value text to return, cost basis to show real dollars again, `corecomp-stealth` to equal `"0"`, and captures `04-restored.png`.

All four states are captured in `.audit/verify/artifacts/<runId>/portfolio-stealth-<timestamp>/`, with `result.json` listing the screenshots, ARIA snapshots, and page errors.

## Gotchas

- The preference is persisted in `localStorage` per origin, so a fresh browser context starts visible unless the journey writes `corecomp-stealth` itself. The bundled journey uses a fresh context and proves persistence through `page.reload()`.
- Only dollar amounts are masked. Percentages, unit counts, dates, and axis thresholds such as `1K` remain visible by design; do not expect them to become bullets.
- CSV downloads keep real values; they are not masked. Do not use a download as proof of hiding.
- The visible-state button is exposed by its accessible name and `aria-pressed`; the tooltip title also swaps between `Hide money amounts` and `Show money amounts`.
- `.head-total-amount` carries the headline text and the page root toggles `is-stealth`. Do not assert on internal formatter output alone; the proof must show the rendered page and reload state.
- Page errors and console errors are recorded in `result.json`. The stealth journey must end with zero page errors.
