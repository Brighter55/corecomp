// User journey: share a portfolio link, open it as an anonymous visitor, then
// toggle stealth mode and prove the visitor's view follows it.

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
  await shoot("02-share-dialog");

  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Portfolio link copied to clipboard.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("heading", { name: "Share portfolio" })).toBeHidden();

  const anon = await newPage({ authenticated: false });
  await anon.goto(new URL(shareUrl).pathname);
  await expect(anon.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();
  await expect(anon.getByText("Shared portfolio")).toBeVisible();
  await expect(anon.locator(".head-total-amount")).toHaveText(visibleTotal);
  await expect(anon.getByRole("button", { name: "Add to portfolio" })).toHaveCount(0);
  await expect(anon.getByRole("button", { name: "More portfolio actions" })).toHaveCount(0);
  await expect(anon.getByRole("button", { name: "Hide money amounts" })).toHaveCount(0);
  await expect(anon.getByRole("button", { name: "Remove" })).toHaveCount(0);
  await shoot("03-shared-visible", anon);
  await snapshot("03-shared-visible-aria", anon);

  await page.getByRole("button", { name: "Hide money amounts" }).click();
  await expect(page.getByRole("button", { name: "Show money amounts" })).toBeVisible();
  await expect(total).toHaveText("$••••••");

  await page.getByRole("button", { name: "More portfolio actions" }).click();
  await page.getByRole("menuitem", { name: /Share portfolio/ }).click();
  await expect(input).toHaveValue(shareUrl);
  await page.getByRole("button", { name: "Done" }).click();

  await anon.reload();
  await expect(anon.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();
  await expect(anon.locator(".head-total-amount")).toHaveText("$••••••");
  await expect(anon.getByText(visibleTotal)).toHaveCount(0);
  await expect(anon.getByRole("button", { name: /money amounts/ })).toHaveCount(0);
  await shoot("04-shared-hidden", anon);
  await snapshot("04-shared-hidden-aria", anon);

  await page.getByRole("button", { name: "Show money amounts" }).click();
  await expect(total).toHaveText(visibleTotal);

  return { shareUrl, visibleTotal, hiddenTotal: "$••••••" };
}
