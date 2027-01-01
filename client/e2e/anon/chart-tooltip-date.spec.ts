/**
 * Chart tooltips: the date a graph tooltip shows must be readable.
 *
 * The redesigned charts paint their own tooltip (`.cc-tip`): a dark pill with a
 * white title line and muted value rows, so the date can never end up
 * white-on-white. jsdom cannot check painted colours against the real
 * stylesheet, so the contrast check lives here.
 *
 * The landing page renders the real graph components from inlined sample data,
 * so the first spec costs no API calls and no anonymous quota. The second uses
 * the net income vs operating cash flow grouped chart on /overview.
 */
import { expect, test } from '../fixtures';

const DARK_TIP_BACKGROUND = 'rgb(28, 30, 33)';
const WHITE_TITLE = 'rgb(255, 255, 255)';

test('the landing sample chart tooltip date is readable', async ({ page }) => {
  await page.goto('/');

  // "Income" is the tab that mounts first and draws bars, not a line; switch to
  // the pricing tab whose line chart shows a dated tooltip on hover.
  await page.getByRole('tab', { name: 'Price Data' }).click();

  const chart = page.locator('.cc-chart[aria-label="Adjusted Monthly Pricing chart"]');
  await expect(chart).toBeVisible();
  const box = await chart.boundingBox();
  if (!box) throw new Error('chart has no box');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

  const tooltip = page.locator('.cc-tip.is-visible');
  await expect(tooltip).toBeVisible();
  const title = tooltip.locator('strong');
  await expect(title).not.toBeEmpty();
  await expect(tooltip).toHaveCSS('background-color', DARK_TIP_BACKGROUND);
  await expect(title).toHaveCSS('color', WHITE_TITLE);
});

test('the Net Income Vs OCF tooltip date is readable', async ({ page }) => {
  await page.goto('/overview/IBM');

  // Same settle signal overview.spec.ts uses: the placeholder is replaced once
  // /pages/current-price lands.
  await expect(page.getByText('Loading company name...')).toHaveCount(0);
  await expect(page.getByText('INTERNATIONAL BUSINESS MACHINES CORP')).toBeVisible();

  // Only the Income Statement section is open by default.
  await page.getByRole('button', { name: 'View Cash Flow Statement' }).click();

  const card = page
    .locator('.sym-chart-card')
    .filter({ has: page.getByRole('heading', { name: 'Net Income Vs OCF' }) });
  await expect(card).toBeVisible();

  await card.locator('.cc-hit').first().hover();

  const tooltip = page.locator('.cc-tip.is-visible');
  await expect(tooltip).toBeVisible();
  const title = tooltip.locator('strong');
  await expect(title).toHaveText(/\d{4}-\d{2}-\d{2}/);
  await expect(tooltip).toHaveCSS('background-color', DARK_TIP_BACKGROUND);
  await expect(title).toHaveCSS('color', WHITE_TITLE);
});
