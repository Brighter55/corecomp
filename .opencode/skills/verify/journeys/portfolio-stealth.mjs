// User journey: hide every dollar amount on the Portfolio page, reload to prove
// the preference persists, then show them again.

export default async function run({ page, expect, shoot, snapshot }) {
  await page.goto("/portfolio");

  await expect(page.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();
  await expect(page.getByText("Portfolio value", { exact: true })).toBeVisible();

  const total = page.locator(".head-total-amount");
  const hide = page.getByRole("button", { name: "Hide money amounts" });
  await expect(hide).toBeVisible();
  await expect(hide).toHaveAttribute("aria-pressed", "false");

  const visibleTotal = (await total.innerText()).trim();
  expect(visibleTotal).toMatch(/^\$[\d,]+\.\d{2}$/);
  await expect(page.getByText(/\$[\d,]+\.\d{2} cost basis/)).toBeVisible();

  await snapshot("01-before-aria");
  await shoot("01-before");

  await hide.click();

  const show = page.getByRole("button", { name: "Show money amounts" });
  await expect(show).toBeVisible();
  await expect(show).toHaveAttribute("aria-pressed", "true");
  await expect(show).toHaveAttribute("title", "Show money amounts");
  await expect(total).toHaveText("$••••••");
  await expect(page.getByText("$•••••• cost basis")).toBeVisible();
  await expect(page.getByText(/\+\$••••••/).first()).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("corecomp-stealth"))).toBe("1");
  await snapshot("02-hidden-aria");
  await shoot("02-hidden");

  await page.reload();

  await expect(page.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Show money amounts" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(total).toHaveText("$••••••");
  await expect(page.getByText("$•••••• cost basis")).toBeVisible();
  await snapshot("03-reloaded-aria");
  await shoot("03-reloaded");

  await page.getByRole("button", { name: "Show money amounts" }).click();

  await expect(page.getByRole("button", { name: "Hide money amounts" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(total).toHaveText(visibleTotal);
  await expect(page.getByText(/\$[\d,]+\.\d{2} cost basis/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("corecomp-stealth"))).toBe("0");
  await snapshot("04-restored-aria");
  await shoot("04-restored");

  return {
    visibleTotal,
    hiddenText: "$••••••",
    storedHidden: "1",
    storedVisible: "0",
  };
}
