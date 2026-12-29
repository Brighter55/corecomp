import { expect, test } from '../fixtures';

test('signed-in visitor on the landing page sees dashboard actions instead of auth actions', async ({ page }) => {
  await page.goto('/');

  const header = page.locator('header');
  const hero = page.locator('#hero');
  const pricing = page.locator('#pricing');

  await expect(header.getByRole('button', { name: 'Go to Dashboard' })).toBeVisible();
  await expect(header.getByRole('button', { name: /^sign in$/i })).toHaveCount(0);
  await expect(header.getByRole('button', { name: /^sign up$/i })).toHaveCount(0);

  await expect(hero.getByRole('button', { name: 'Go to Dashboard' })).toBeVisible();
  await expect(hero.getByRole('button', { name: /try out/i })).toHaveCount(0);
  await expect(hero.getByRole('button', { name: /sign up/i })).toHaveCount(0);

  await expect(pricing.getByRole('button', { name: 'Go to Dashboard' })).toBeVisible();
  await expect(pricing.getByRole('button', { name: /get started/i })).toHaveCount(0);

  await header.getByRole('button', { name: 'Go to Dashboard' }).click();
  await expect(page).toHaveURL(/\/overview$/);
});
