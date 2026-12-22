import { expect, test } from '@playwright/test';

test('loads app shell with dark default and light theme override', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'BCA Sem-6 Hub' })).toBeVisible();

  const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(darkBg).toBe('rgb(11, 15, 25)');

  await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'light');
  });
  const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(lightBg).toBe('rgb(250, 249, 246)');
});
