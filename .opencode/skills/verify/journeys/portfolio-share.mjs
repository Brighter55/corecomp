// User journey: share a portfolio link, open it as an anonymous visitor, then
// toggle stealth inside the share dialog and prove the visitor view follows the
// saved setting instead of the owner's eye button.

export default async function run({ page, newPage, expect, shoot, snapshot }) {
  await page.goto("/portfolio");
  await expect(page.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();
  await expect(page.getByText("Portfolio value", { exact: true })).toBeVisible();

  const total = page.locator(".head-total-amount");
  await expect(page.getByRole("button", { name: "Hide money amounts" })).toBeVisible();
  const visibleTotal = (await total.innerText()).trim();
  expect(visibleTotal).toMatch(/^\$[\d,]+\.\d{2}$/);

  await page.getByRole("button", { name: "More portfolio actions" }).click();
  await expect(page.getByRole("menuitem", { name: /Share portfolio/ })).toBeVisible();
  await shoot("01-share-menu");
  await page.getByRole("menuitem", { name: /Share portfolio/ }).click();

  await expect(page.getByRole("heading", { name: "Share portfolio" })).toBeVisible();
  const input = page.getByLabel("Portfolio link");
  await expect(input).toHaveValue(/\/portfolio\/share\/[0-9a-f-]{36}$/);
  const shareUrl = await input.inputValue();
  const shareSwitch = page.getByRole("switch", { name: "Hide money amounts" });
  await expect(shareSwitch).toHaveCount(1);
  await expect(shareSwitch).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  await shoot("02-share-dialog");

  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Portfolio link copied to clipboard.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();

  await shareSwitch.click();
  await expect(shareSwitch).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("button", { name: "Save" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Copy link" })).toBeDisabled();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Share settings saved.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Copy link" })).toBeEnabled();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("heading", { name: "Share portfolio" })).toBeHidden();

  const anon = await newPage({ authenticated: false });
  await anon.goto(new URL(shareUrl).pathname);
  await expect(anon.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();
  await expect(anon.getByText("Shared portfolio")).toBeVisible();
  await expect(anon.locator(".head-total-amount")).toHaveText("$••••••");
  await expect(anon.getByRole("button", { name: "Add to portfolio" })).toHaveCount(0);
  await expect(anon.getByRole("button", { name: "More portfolio actions" })).toHaveCount(0);
  await expect(anon.getByRole("button", { name: "Hide money amounts" })).toHaveCount(0);
  await expect(anon.getByRole("button", { name: "Remove" })).toHaveCount(0);
  await shoot("03-shared-hidden", anon);
  await snapshot("03-shared-hidden-aria", anon);

  await page.getByRole("button", { name: "Hide money amounts" }).click();
  await expect(page.getByRole("button", { name: "Show money amounts" })).toBeVisible();
  await expect(total).toHaveText("$••••••");
  await page.getByRole("button", { name: "Show money amounts" }).click();
  await expect(total).toHaveText(visibleTotal);

  await page.getByRole("button", { name: "More portfolio actions" }).click();
  await page.getByRole("menuitem", { name: /Share portfolio/ }).click();
  await expect(input).toHaveValue(shareUrl);
  await expect(shareSwitch).toHaveAttribute("aria-checked", "true");

  await anon.reload();
  await expect(anon.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();
  await expect(anon.locator(".head-total-amount")).toHaveText("$••••••");
  await shoot("04-shared-still-hidden", anon);

  await shareSwitch.click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(shareSwitch).toHaveAttribute("aria-checked", "false");
  await page.getByRole("button", { name: "Done" }).click();

  await anon.reload();
  await expect(anon.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();
  await expect(anon.locator(".head-total-amount")).toHaveText(visibleTotal);
  await shoot("05-shared-visible", anon);
  await snapshot("05-shared-visible-aria", anon);

  return { shareUrl, visibleTotal, hiddenTotal: "$••••••" };
}
