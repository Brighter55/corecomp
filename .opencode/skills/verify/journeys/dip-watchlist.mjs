// User journey: an anonymous visitor adds a ticker to the Dip watchlist,
// reloads to prove localStorage persistence, and removes it again.

export default async function run({ newPage, expect, shoot, snapshot }) {
  const page = await newPage({
    authenticated: false,
    localStorage: {
      corecomp_anonymous_session_id: "77777777-7777-4777-8777-777777777777",
    },
  });

  await page.goto("/dip");
  await expect(page.getByTestId("dip-empty")).toContainText("Add a ticker to your watchlist");
  await snapshot("01-empty-aria");
  await shoot("01-empty");

  await page.getByLabel("Search ticker").fill("AAPL");
  await page.getByRole("option", { name: /AAPL/ }).click();
  await expect(
    page.getByRole("button", { name: "Remove AAPL from watchlist" }),
  ).toBeVisible();
  await expect(page.getByTestId("dip-loading")).toBeHidden();
  await snapshot("02-added-aria");
  await shoot("02-added");

  await page.reload();
  await expect(
    page.getByRole("button", { name: "Remove AAPL from watchlist" }),
  ).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem("corecomp_dip_watchlist"));
  expect(JSON.parse(stored ?? "[]")).toEqual(["AAPL"]);

  await page.getByRole("button", { name: "Remove AAPL from watchlist" }).click();
  await expect(page.getByTestId("dip-empty")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("dip-empty")).toBeVisible();
  const afterRemoval = await page.evaluate(() =>
    localStorage.getItem("corecomp_dip_watchlist"),
  );
  expect(JSON.parse(afterRemoval ?? "[]")).toEqual([]);
  await snapshot("03-removed-aria");
  await shoot("03-removed");

  return { storedAfterReload: "AAPL", storedAfterRemoval: "[]" };
}
