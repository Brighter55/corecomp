# Portfolio sharing

The Portfolio page has a more-actions menu beside Add. Share portfolio creates a stable public link to a read-only view of the portfolio. The share dialog has its own stealth toggle and Save button, separate from the owner's eye button: the shared link keeps whatever setting the owner saved, even when the owner toggles stealth on the portfolio page.

## Sub-features

- `share-menu` opens from the three-dot button labelled `More portfolio actions`, next to Add, and contains the `Share portfolio` item.
- `share-dialog` loads an existing share link or creates one, shows it in a readonly input, and offers Copy link with Copied feedback, a Done button, and a Save button.
- `share-stealth-toggle` is the `Hide money amounts` switch in the dialog. Changing it only edits the draft; Save persists it and shows `Share settings saved.` Copy link is disabled while the draft differs from the saved setting and becomes enabled again after Save or when toggled back.
- `share-readonly` opens `/portfolio/share/:token` without signing in, shows the shared portfolio cards and transactions, and hides Add, the more-actions menu, Remove buttons, and the stealth toggle.
- `share-stealth` applies the saved link setting to the shared view. Turning the owner's portfolio stealth off or on does not change the shared link.

## How to get to it (user POV)

- Sign in and open `/portfolio`; use the three-dot `More portfolio actions` button beside `Add`, then choose `Share portfolio`.
- In the dialog, use the `Hide money amounts` switch and Save to choose whether visitors see money, then copy the link and open it in a signed-out browser context.
- Back on `/portfolio`, toggle the owner eye button and reopen the share dialog to confirm the link setting stays separate.

## Driving it with control.mjs

Preconditions:

- `node .opencode/skills/verify/control.mjs launch` has completed and `doctor` passes.
- The seeded `verify@corecomp.test` account has two transactions and starts with visible amounts.

- **Open the share dialog.** Run `node .opencode/skills/verify/control.mjs drive .opencode/skills/verify/journeys/portfolio-share.mjs`. The journey opens the more-actions menu, chooses `Share portfolio`, asserts the dialog heading, a `/portfolio/share/<uuid>` link, the `Hide money amounts` switch off, Save disabled, and captures `01-share-menu.png` and `02-share-dialog.png`. It clicks Copy link and expects `Portfolio link copied to clipboard.` and `Copied`.
- **Save a hidden link.** The same journey flips the dialog switch on, clicks Save, expects `Share settings saved.` and Save disabled again, then closes with Done.
- **Open as a visitor.** A fresh unauthenticated page opens the shared path and expects `Portfolio`, `Shared portfolio`, `$••••••`, no Add or more-actions button, no stealth toggle, and no Remove buttons, capturing `03-shared-hidden.png`.
- **Prove separation and Save.** The owner toggles the portfolio eye hidden then visible again, reopens the dialog, and expects the same link and the switch still on. Reloading the visitor page still shows `$••••••`, capturing `04-shared-still-hidden.png`. Flipping the dialog switch off and clicking Save makes the reloaded visitor page show the visible total again, capturing `05-shared-visible.png`.

Evidence lands in `.audit/verify/artifacts/<runId>/portfolio-share-<timestamp>/`, with `result.json` recording the link, visible total, hidden total, and any page or console errors.

## Gotchas

- The visitor page is opened in a fresh unauthenticated context. Its `/accounts/me` check returns 401, so one console resource error per anonymous load is expected; page errors must remain zero.
- The share link is stable per account. Opening the dialog again must return the same URL, not a new token, and must load the saved link switch instead of the owner's current stealth state.
- Copy link is disabled while the switch has unsaved changes and shows the tooltip `Save your changes before copying the link`. Only Save changes the visitor view and re-enables copying.
- Unsaved switch changes are discarded when the dialog closes with Done.
- The dialog is a native `<dialog>`; scope queries to the visible dialog when locating controls shared with other dialogs.
