import { expect, test } from '@playwright/test';

test('Home -> Subject -> Module -> Complete -> persist -> Continue -> TOC -> FAB quiz chooser', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // Home
  await page.goto('/#/');
  await expect(page.getByText('0/25')).toBeVisible();
  await page.getByRole('link', { name: /E-Commerce Technologies/i }).click();

  // Subject
  await expect(page.getByRole('heading', { level: 1, name: 'E-Commerce Technologies' })).toBeVisible();
  await page.getByRole('link', { name: /Introduction to E-Commerce/i }).first().click();

  // Module
  await expect(page.getByRole('heading', { level: 1, name: 'Introduction to E-Commerce' })).toBeVisible();
  const markBtn = page.getByRole('button', { name: 'Mark complete' }).first();
  await markBtn.click();
  await expect(page.getByRole('button', { name: 'Completed' }).first()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByText(/Marked complete · 1 of 25 modules/)).toBeVisible();

  // Reload persistence
  await page.reload();
  await expect(page.getByRole('button', { name: 'Completed' }).first()).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  // TOC open & select heading
  const tocBtn = page.getByRole('button', { name: 'Open contents' });
  await expect(tocBtn).toBeVisible();
  await tocBtn.click();
  const tocDialog = page.getByRole('dialog', { name: 'On this page' });
  await expect(tocDialog).toBeVisible();
  await tocDialog.getByRole('button', { name: /6\. Quick Revision/i }).click();
  await expect(tocDialog).toBeHidden();
  await expect(page.getByRole('heading', { name: /6\. Quick Revision/ })).toBeFocused();

  // FAB -> Mode chooser -> Quiz route
  await page.getByRole('button', { name: 'Quiz me on this module' }).click();
  const sheet = page.getByRole('dialog', { name: 'Practice this module' });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: /MCQ/i }).click();
  await expect(page).toHaveURL(/#\/quiz\/BCA60116\/1\?mode=mcq/);

  // Home reflects 1/25 and Continue advances to M2
  await page.goto('/#/');
  await expect(page.getByText('1/25')).toBeVisible();
  await expect(page.getByText(/Up next: BCA60116 · M2/)).toBeVisible();

  // Zero overflow check
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});
