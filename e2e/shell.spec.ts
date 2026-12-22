import { expect, test } from '@playwright/test';

const ROUTES = [
  '/#/',
  '/#/subject/BCA60117',
  '/#/subject/BCA60117/module/3',
  '/#/quiz',
  '/#/quiz/BCA60117/3?mode=mcq',
  '/#/search',
  '/#/project',
  '/#/settings',
  '/#/unknown-route',
];

test('all placeholder routes render cleanly with no horizontal overflow', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.locator('main h1')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow, `horizontal overflow on ${route}`).toBe(false);
  }

  expect(errors).toEqual([]);
});

test('navigation aria-current and responsive shell switch', async ({ page }, testInfo) => {
  await page.goto('/#/');
  const isDesktop = testInfo.project.name === 'desktop-chromium';

  const sidebar = page.locator('aside[aria-label="Sidebar"]');
  const bottomNav = page.locator('nav[aria-label="Primary"]').last();

  if (isDesktop) {
    await expect(sidebar).toBeVisible();
    await expect(page.locator('nav.md\\:hidden')).toBeHidden();
    await expect(sidebar.getByRole('link', { name: 'Subjects' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await sidebar.getByRole('link', { name: 'Settings' }).click();
    await expect(sidebar.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  } else {
    await expect(sidebar).toBeHidden();
    await expect(bottomNav).toBeVisible();
    await expect(bottomNav.getByRole('link', { name: 'Subjects' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await bottomNav.getByRole('link', { name: 'Settings' }).click();
    await expect(bottomNav.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  }
});

test('theme toggle persists across reload without dark flash', async ({ page }) => {
  await page.goto('/#/settings');
  await page.getByRole('radio', { name: 'Light' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  // Record data-theme right when head init script finishes on reload.
  await page.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      (window as unknown as { __earlyTheme?: string | null }).__earlyTheme =
        document.documentElement.getAttribute('data-theme');
    });
  });

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const earlyTheme = await page.evaluate(
    () => (window as unknown as { __earlyTheme?: string | null }).__earlyTheme,
  );
  expect(earlyTheme).toBe('light');
});
