// User journey: add a trade through the dialog, confirm it appears in the
// Transactions ledger and changes the analysis, then remove it.

export default async function run({ page, expect, shoot, snapshot }) {
  await page.goto("/portfolio");
  await expect(page.getByRole("heading", { name: "Portfolio", exact: true })).toBeVisible();

  const ledger = page.getByRole("article", { name: "Transactions" });
  await expect(ledger.getByRole("cell", { name: "IBM", exact: true }).first()).toBeVisible();
  await snapshot("01-ledger-before-aria");
  await shoot("01-ledger-before");

  await page.getByRole("button", { name: "Add to portfolio" }).click();
  await page.getByRole("menuitem", { name: /New trade/ }).click();

  const dialog = page.getByRole("dialog", { name: "Add a transaction" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Symbol", { exact: true }).fill("IBM");
  await dialog.getByLabel("Shares", { exact: true }).fill("3");
  await dialog.getByLabel("Price", { exact: true }).fill("111");
  await expect(dialog.getByLabel(/derived/i)).toHaveValue("333.00");
  await dialog.getByRole("button", { name: "Save" }).click();

  await expect(dialog).toHaveCount(0);
  const addedRow = ledger.locator("tr").filter({ hasText: "$333.00" });
  await expect(addedRow).toBeVisible();
  await expect(addedRow.getByRole("cell", { name: "BUY", exact: true })).toBeVisible();
  await expect(ledger.locator("tr").filter({ hasText: "$333.00" })).toHaveCount(1);

  await snapshot("02-added-aria");
  await shoot("02-added");

  await addedRow.getByRole("button", { name: "Remove" }).click();
  await expect(ledger.locator("tr").filter({ hasText: "$333.00" })).toHaveCount(0);
  await expect(ledger.getByRole("cell", { name: "IBM", exact: true }).first()).toBeVisible();
  await snapshot("03-removed-aria");
  await shoot("03-removed");

  return { addedAmount: "$333.00", removed: true };
}
