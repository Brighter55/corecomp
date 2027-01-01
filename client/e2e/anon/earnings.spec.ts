/**
 * `/earnings` in a real browser.
 *
 * The mock payload's dates are relative to today, so the current Mon-Fri
 * window can be empty on a weekend. Clicking "Next week" always overlaps the
 * seeded rows whatever day the suite runs, which keeps the assertions below
 * calendar-independent.
 *
 * The exhausted-visitor test is the browser-only half: `/pages/earnings-calendar`
 * is AllowAny on purpose, and only the real stack (Redis quota, CORS, the
 * browser's localStorage session) can show that paging the calendar neither
 * spends nor is blocked by the free allowance.
 */
import { expect, test } from '../fixtures';

const EXHAUSTED_SESSION = '66666666-6666-4666-8666-666666666666';

async function openNextWeek(page: import('@playwright/test').Page) {
  await page.goto('/earnings');
  await expect(page.getByRole('heading', { name: 'Earnings Calendar' })).toBeVisible();
  await expect(page.getByTestId('earnings-loading')).toHaveCount(0);

  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(page.getByTestId('earnings-tile').first()).toBeVisible();
}

async function chooseFilter(page: import('@playwright/test').Page, label: string) {
  await page.getByRole('button', { name: 'Filter stocks' }).click();
  await page.getByRole('radio', { name: label }).click();
}

test('renders the calendar, filters client-side, and switches to the monthly grid', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (
      request.method() === 'POST' &&
      request.url().includes('/pages/earnings-calendar')
    ) {
      requests.push(new URL(request.url()).pathname);
    }
  });

  await openNextWeek(page);

  // Mount asked for the current week, "Next week" asked for the next one.
  await expect.poll(() => requests.length).toBe(2);

  // "Popular stocks" is computed server-side even in MOCK (market caps are not
  // resolved there, but the curated list still is), so a popular tile survives.
  await chooseFilter(page, 'Popular stocks');
  await expect(page.getByTestId('earnings-tile').first()).toBeVisible();

  // MOCK resolves no market caps, so every threshold filter empties the board.
  await chooseFilter(page, 'Market cap 100B+');
  await expect(page.getByTestId('earnings-filter-empty')).toContainText(
    'No stocks match this filter.',
  );

  await chooseFilter(page, 'All stocks');
  await expect(page.getByTestId('earnings-tile').first()).toBeVisible();

  // Filtering narrows what is already in hand; it must not hit the API again.
  expect(requests, 'changing the filter refetched the calendar').toHaveLength(2);

  await page.getByRole('button', { name: 'Monthly' }).click();
  await expect(page.getByRole('button', { name: 'Monthly' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // A month grid is 4 to 6 weeks of five weekday cells each.
  await expect
    .poll(() => page.getByTestId('month-cell').count())
    .toBeGreaterThanOrEqual(20);
});

test('an exhausted visitor still sees the calendar', async ({ page, request }) => {
  // /pages/earnings-calendar is AllowAny, so spend the allowance through a
  // quota-guarded sibling first: five symbols fill it exactly.
  for (const symbol of ['AAPL', 'MSFT', 'COST', 'TROW', 'VICI']) {
    const response = await request.post('http://localhost:8000/pages/info', {
      headers: {
        'X-Anonymous-Session': EXHAUSTED_SESSION,
        'Content-Type': 'application/json',
      },
      data: { symbol },
    });
    expect(response.status(), `priming quota with ${symbol}`).toBe(200);
  }

  await page.addInitScript(
    (session: string) =>
      localStorage.setItem('corecomp_anonymous_session_id', session),
    EXHAUSTED_SESSION,
  );

  await openNextWeek(page);

  // The negative case gives the test teeth: a quota-guarded route would have
  // bounced this visitor to /login (see anon/overview.spec.ts).
  await expect(page).toHaveURL(/\/earnings$/);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
