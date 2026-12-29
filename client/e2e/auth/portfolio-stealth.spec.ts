/**
 * Portfolio stealth mode in a real browser.
 *
 * The jsdom tests cover the mask logic and the localStorage writes. This layer
 * covers the two facts jsdom cannot: the real reload restores the hidden state
 * from browser storage, and the toggle drives the rendered page the way a
 * signed-in visitor actually sees it.
 *
 * The auth project starts with the minted JWT cookie and a clean localStorage,
 * so every test begins with amounts visible unless it writes the preference
 * itself.
 */
import type { Page } from '@playwright/test';

import { expect, test } from '../fixtures';

const STORAGE_KEY = 'corecomp-stealth';
const MASKED_TOTAL = '$••••••';

async function openPortfolio(page: Page) {
  await page.goto('/portfolio');
  await expect(page.getByRole('heading', { level: 1, name: 'Portfolio' })).toBeVisible();
  await expect(page.getByText('Loading your portfolio…')).toHaveCount(0);
}

test('stealth mode hides money amounts across reload and restores them', async ({ page }) => {
  await openPortfolio(page);

  const hideButton = page.getByRole('button', { name: 'Hide money amounts' });
  await expect(hideButton).toHaveAttribute('aria-pressed', 'false');

  const total = page.locator('.head-total-amount');
  await expect(total).toHaveText(/^\$[\d,]+\.\d{2}$/);
  const original = await total.innerText();
  expect(original).not.toBe('$0.00');

  await hideButton.click();

  await expect(
    page.getByRole('button', { name: 'Show money amounts' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(total).toHaveText(MASKED_TOTAL);
  await expect(page.locator('.head-change')).toContainText('%');
  await expect(
    page
      .getByRole('article', { name: 'Transactions' })
      .getByRole('cell', { name: MASKED_TOTAL })
      .first(),
  ).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe('1');

  // The real reload is the point: the hidden state must come back from storage.
  await page.reload();
  await expect(page.getByText('Loading your portfolio…')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Show money amounts' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(total).toHaveText(MASKED_TOTAL);
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe('1');

  await page.getByRole('button', { name: 'Show money amounts' }).click();

  await expect(
    page.getByRole('button', { name: 'Hide money amounts' }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(total).toHaveText(original);
  await expect(page.getByText(MASKED_TOTAL)).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe('0');
});

test('starts hidden when the preference is stored', async ({ page }) => {
  await page.addInitScript((key: string) => localStorage.setItem(key, '1'), STORAGE_KEY);

  await openPortfolio(page);

  await expect(
    page.getByRole('button', { name: 'Show money amounts' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.head-total-amount')).toHaveText(MASKED_TOTAL);
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe('1');
});
