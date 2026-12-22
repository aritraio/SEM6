import { expect, test } from '@playwright/test';

test.describe('Global Search', () => {
  test('browses all modules when empty, finds RSA with highlight, and jumps to heading', async ({
    page,
  }) => {
    await page.goto('/#/search');
    await expect(page.getByText('Browse all modules')).toBeVisible();
    await expect(page.getByText('BCA60117 · Cyber Security')).toBeVisible();

    const searchInput = page.getByRole('searchbox', { name: 'Search modules and topics' });
    await searchInput.fill('RSA');

    await expect(page.getByText(/result.*for "RSA"/)).toBeVisible();
    const rsaHit = page.getByRole('link', { name: /BCA60117 · Module 3/ }).first();
    await expect(rsaHit).toBeVisible();
    await expect(rsaHit.locator('mark').first()).toBeVisible();

    await rsaHit.click();
    await expect(page).toHaveURL(/#\/subject\/BCA60117\/module\/3$/);
    await expect(page.getByRole('heading', { level: 1, name: /Cryptography/ })).toBeVisible();
  });

  test('shows empty state with suggested chips and supports keyboard shortcut', async ({
    page,
  }) => {
    await page.goto('/#/');
    await expect(page.getByRole('link', { name: /Continue studying/ })).toBeVisible();
    await page.keyboard.press('Control+k');
    await expect(page).toHaveURL(/#\/search$/);

    const searchInput = page.getByRole('searchbox', { name: 'Search modules and topics' });
    await searchInput.fill('zzzxqynoresults');
    await expect(page.getByText(/No matches for "zzzxqynoresults"/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'IT Act 2000' })).toBeVisible();
  });
});
