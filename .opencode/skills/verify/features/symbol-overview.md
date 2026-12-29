# Symbol overview

The symbol overview page at `/overview/:symbol` shows a company's identity, market data, and collapsible fundamental statement cards for a chosen symbol using the configured data provider.

## Sub-features

- `overview-load` resolves the symbol from the route and fetches the current price, company info, statements, and composite ratios.
- `overview-hero` shows the company name and exchange/sector badges once the price request settles.
- `overview-accordion` shows statement sections as accordions with `Income Statement` open by default on the MOCK fixture.
- `overview-period` switches statements and graphs between `Annually` and `Quarterly`.
- `overview-quota-redirect` sends an anonymous visitor to `/login` with the quota message once five unique symbols are spent.

## How to get to it (user POV)

- Open `/overview/IBM` directly, or search for a symbol and choose it from the results.
- Use the `Annually` and `Quarterly` buttons above the statement accordion to change the reporting period.
- Expand or collapse statement sections by choosing their headings.

## Driving it with control.mjs

Preconditions:

- `node .opencode/skills/verify/control.mjs launch` has completed and `doctor` passes.
- `e2e_prepare` seeded the `IBM` row with name `INTERNATIONAL BUSINESS MACHINES CORP`, and the MOCK statement fixtures are present.

- **Open the overview.** Navigate to `/overview/IBM`. Run `node .opencode/skills/verify/control.mjs drive .opencode/skills/verify/journeys/symbol-overview.mjs`. The journey waits for `Loading company name...` to disappear, expects the seeded name, the `About` heading, `NYSE`, `TECHNOLOGY`, the `Revenue` heading, and 15 `/pages/` POST requests on mount, capturing `01-overview.png`.
- **Switch the reporting period.** Choose `Quarterly`. The journey expects the `Quarterly` button to take the active styling and captures `02-quarterly.png`.
- **Inspect proof.** Open `.audit/verify/artifacts/<runId>/symbol-overview-<timestamp>/`: `01-overview.png`, `02-quarterly.png`, both ARIA snapshots, and `result.json` should show the settled name and request count.

## Gotchas

- `Revenue` is a substring of `Cost Of Revenue` and similar labels; use exact accessible-name matching for the `Revenue` heading.
- Wait for `Loading company name...` to disappear and the seeded name to appear. The placeholder is not a loading spinner and can render briefly before the price request lands.
- The 15 POST count is for the production build (`client/dist-verify`) with `MOCK=True`; a Vite dev server under React StrictMode would double-invoke effects and show a different count.
- The `Quarterly` button has no `aria-pressed` state; verify the active style or the rendered graphs rather than pressing state.
- The MOCK backend serves deterministic IBM data from `pages/statement_samples/`; missing fixtures under `MOCK=True` produce backend 500s and a failed journey.
- Stock logos come from an external host and may fail to load in a restricted environment; the app falls back to a ticker chip, so assert the seeded name and page headings, not an `<img>` logo.
