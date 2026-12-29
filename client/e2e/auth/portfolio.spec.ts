/**
 * The signed-in `/portfolio` page against the seeded ledger.
 *
 * `e2e_prepare` resets the e2e account's transactions to two known BUY trades
 * (IBM and AAPL) before the servers start, so the load test has real holdings
 * to render rather than the empty state.
 *
 * The add/remove test cleans up its own trade so the seeded ledger is restored
 * even within the same run.
 */
import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures';

async function openPortfolio(page: Page) {
  await page.goto('/portfolio');
  await expect(page.getByRole('heading', { level: 1, name: 'Portfolio' })).toBeVisible();
  await expect(page.getByText('Loading your portfolio…')).toHaveCount(0);
}

function transactionsTable(page: Page) {
  return page.getByRole('article', { name: 'Transactions' });
}

test('renders the seeded portfolio for the signed-in account', async ({ page }) => {
  await openPortfolio(page);

  await expect(page.getByText('Portfolio value', { exact: true })).toBeVisible();
  await expect(page.getByText('Portfolio performance', { exact: true })).toBeVisible();
  await expect(page.getByText('Dynamics of portfolio returns', { exact: true })).toBeVisible();
  await expect(page.getByText('Holdings performance', { exact: true })).toBeVisible();

  const rows = transactionsTable(page).getByRole('row');
  await expect(rows.filter({ hasText: 'IBM' })).toBeVisible();
  await expect(rows.filter({ hasText: 'AAPL' })).toBeVisible();

  const total = page.locator('.head-total-amount');
  await expect(total).toHaveText(/^\$[\d,]+\.\d{2}$/);
  expect(await total.innerText()).not.toBe('$0.00');
  await expect(page.getByText(/Could not load your portfolio/)).toHaveCount(0);
});

test('adds a trade, keeps it across reload, and removes it again', async ({ page }) => {
  await openPortfolio(page);

  await page.getByRole('button', { name: 'Add to portfolio' }).click();
  await page.getByRole('menuitem', { name: /New trade/ }).click();
  await expect(page.getByRole('heading', { name: 'Add a transaction' })).toBeVisible();

  // Every dialog stays mounted in the DOM, so scope to the open one to avoid
  // matching the split dialog's identical Symbol field.
  const form = page.locator('dialog[open]');
  await form.getByLabel('Symbol').fill('MSFT');
  // exact: the derived-total label also contains the word "shares".
  await form.getByLabel('Shares', { exact: true }).fill('2');
  await form.getByLabel('Price', { exact: true }).fill('150');
  await form.getByRole('button', { name: 'Save' }).click();

  const table = transactionsTable(page);
  const row = table.getByRole('row').filter({ hasText: 'MSFT' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('$300.00');

  await page.reload();
  await expect(page.getByText('Loading your portfolio…')).toHaveCount(0);
  await expect(row).toBeVisible();

  await row.getByRole('button', { name: 'Remove' }).click();
  await expect(row).toHaveCount(0);

  await page.reload();
  await expect(page.getByText('Loading your portfolio…')).toHaveCount(0);
  await expect(table.getByRole('row').filter({ hasText: 'MSFT' })).toHaveCount(0);
});
