# Portfolio sharing

The Portfolio page has a more-actions menu beside Add. Share portfolio creates a stable public link to a read-only view of the portfolio, and the shared view follows the owner's stealth setting: hidden amounts stay hidden for visitors, visible amounts stay visible.

## Sub-features

- `share-menu` opens from the three-dot button labelled `More portfolio actions`, next to Add, and contains the `Share portfolio` item.
- `share-dialog` creates or reuses the account's share link, shows it in a readonly input, and offers Copy link with Copied feedback and a Done button.
- `share-readonly` opens `/portfolio/share/:token` without signing in, shows the shared portfolio cards and transactions, and hides Add, the more-actions menu, Remove buttons, and the stealth toggle.
- `share-stealth` carries the owner's stealth preference to the shared view; toggling stealth updates the same link so a reload of the shared view masks or reveals money amounts.
- `share-copy` copies the full shared URL to the clipboard when available and confirms it in the dialog feedback region.

## How to get to it (user POV)

- Sign in and open `/portfolio`; use the three-dot `More portfolio actions` button beside `Add`, then choose `Share portfolio`.
- Copy the link and open it in a signed-out browser context.
- Back on `/portfolio`, toggle the eye button (`Hide money amounts` / `Show money amounts`) and reload the shared link to see the visitor view follow it.

## Driving it with control.mjs

Preconditions:

- `node .opencode/skills/verify/control.mjs launch` has completed and `doctor` passes.
- The seeded `verify@corecomp.test` account has two transactions and starts with visible amounts.

- **Open the share dialog.** Run `node .opencode/skills/verify/control.mjs drive .opencode/skills/verify/journeys/portfolio-share.mjs`. The journey opens the more-actions menu, chooses `Share portfolio`, asserts the dialog heading and a `/portfolio/share/<uuid>` input link, captures `01-share-menu.png` and `02-share-dialog.png`, clicks `Copy link`, and expects `Portfolio link copied to clipboard.` and `Copied`.
- **Open as a visitor.** The same journey opens a fresh unauthenticated page at the shared path. It expects the `Portfolio` heading, `Shared portfolio`, the visible total, no Add or more-actions button, no stealth toggle, and no Remove buttons, capturing `03-shared-visible.png`.
- **Show stealth reaches the visitor.** Back on the owner page, the journey clicks `Hide money amounts`, expects the headline to become `$••••••`, reopens the share dialog to confirm the same URL, then reloads the visitor page and expects `$••••••` with the visible total gone and no money toggle, capturing `04-shared-hidden.png`. It restores visible amounts on the owner page before returning.

Evidence lands in `.audit/verify/artifacts/<runId>/portfolio-share-<timestamp>/`, with `result.json` recording the link, visible total, hidden total, and any page or console errors.

## Gotchas

- The visitor page is opened in a fresh unauthenticated context. Its `/accounts/me` check returns 401, so two console resource errors are expected; page errors must remain zero.
- The share link is stable per account. Opening the dialog again must return the same URL, not a new token.
- Clicking Copy link needs a real clipboard path; do not substitute an internal helper or assert only on the input value.
- Rapidly toggling stealth updates the same link; the last click wins. Reopen the dialog or reload the visitor page to observe the server state, since an already-open visitor tab does not live-update.
- The dialog is a native `<dialog>`; scope queries to the visible dialog when locating controls shared with other dialogs.
