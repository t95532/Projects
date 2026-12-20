import { expect, test } from './fixtures.ts';

test('Home shows the same headline and resume before the app starts, without leaking onto deep links', async ({
  page,
}) => {
  // Block the application module, keeping the small bootstrap, CSS and image available.
  const entry = /\/assets\/index-[^/]+\.js$/;
  await page.route(entry, (route) => route.abort());
  await page.goto('/');
  const headline = page.locator('.hero h1');
  const lead = page.locator('.hero .lead');
  const preview = page.locator('.hero .paper img');
  await expect(headline).toBeVisible();
  await expect(page.getByText('Loading resume tools…')).toBeVisible();
  const copy = [await headline.textContent(), (await lead.innerText()).trim(), await preview.getAttribute('src')];
  await page.goto('/privacy#your-data');
  await expect(headline).toHaveCount(0);
  await page.unroute(entry);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Create resume', exact: true })).toBeVisible();
  expect([await headline.textContent(), (await lead.innerText()).trim(), await preview.getAttribute('src')]).toEqual(
    copy,
  );
});
