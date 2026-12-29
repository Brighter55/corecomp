# CoreComp verification map

This directory is the maintained source for verifying user-facing behavior of CoreComp. Read the index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch the isolated stack with `node .opencode/skills/verify/control.mjs launch` from the repository root.
- The stack runs `MOCK=True` on `http://localhost:4183` (SPA) and `http://localhost:8010` (Django), with Redis DB 3 and the dedicated account `verify@corecomp.test` seeded with two transactions.
- Run `node .opencode/skills/verify/control.mjs doctor` and require every line to pass before driving.
- Never drive the developer servers on `8000`/`5173` for a proof: those use live WiseSheets data and the developer's account.
- Never drive an instance this verification run did not launch.

## Driving conventions

- Start every recipe from the baseline state unless its preconditions say otherwise.
- Prefer ARIA roles and accessible names over CSS selectors or DOM position.
- Treat every command as literal. Run jobs from the repository root.
- Run browser journeys through `node .opencode/skills/verify/control.mjs drive <journey.mjs>`.
- Keep state changes reversible: the driver gives each journey a fresh browser context, and the bundled transaction journey removes the trade it adds.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes an ARIA snapshot and a full-page screenshot with the app identity visible.
- Persistence proof includes a reload or a second browser context.
- Record the feature ID and entry point used with every artifact.
- Report an unreachable path with the attempted command and the unmet precondition.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with control.mjs` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands, and observable proof.

## Features

- [Portfolio stealth mode](./portfolio-stealth.md) covers hiding and restoring money amounts, page scope, and persistence.
- [Portfolio sharing](./portfolio-share.md) covers creating a public read-only link and carrying stealth mode to the visitor view.
- [Portfolio ledger and analysis](./portfolio-transactions.md) covers signed-in portfolio loading, adding and removing trades, and the analysis cards.
- [Dip watchlist](./dip-watchlist.md) covers anonymous Dip watchlist search, persistence, and moving-average switching.
- [Symbol overview](./symbol-overview.md) covers the `/overview/:symbol` fundamentals page driven by the MOCK provider.
