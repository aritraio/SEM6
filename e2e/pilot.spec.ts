import { expect, test } from '@playwright/test';

const PILOTS = [
  { route: '/#/subject/BCA60117/module/3', title: 'Cryptography', minDiagrams: 3 },
  { route: '/#/subject/BCA60116/module/1', title: 'Introduction to E-Commerce', minDiagrams: 2 },
];

for (const pilot of PILOTS) {
  test(`pilot renders math, Mermaid, answers, and no overflow: ${pilot.title}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto(pilot.route);
    await expect(page.getByRole('heading', { level: 1, name: pilot.title })).toBeVisible();

    // Scroll through page so IntersectionObserver loads every Mermaid diagram.
    const diagramContainers = page.locator('[data-rendered]');
    await expect(diagramContainers.first()).toBeAttached({ timeout: 10_000 });
    const count = await diagramContainers.count();
    expect(count).toBeGreaterThanOrEqual(pilot.minDiagrams);

    for (let i = 0; i < count; i += 1) {
      await diagramContainers.nth(i).scrollIntoViewIfNeeded();
      await expect(diagramContainers.nth(i)).toHaveAttribute('data-rendered', 'true', {
        timeout: 15_000,
      });
      await expect(diagramContainers.nth(i).locator('[role="img"] svg')).toBeVisible();
    }

    // Zero Mermaid errors
    await expect(page.locator('.mermaid-error')).toHaveCount(0);

    // KaTeX math rendered cleanly
    await expect(page.locator('.katex').first()).toBeVisible();

    // Expand every exercise answer and verify native keyboard toggle on first summary.
    const summaries = page.locator('details.exercise-answer > summary');
    const summaryCount = await summaries.count();
    expect(summaryCount).toBeGreaterThanOrEqual(3);

    await summaries.first().focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('details.exercise-answer').first()).toHaveAttribute('open', '');

    for (let i = 1; i < summaryCount; i += 1) {
      await summaries.nth(i).click();
    }

    // Verify no horizontal overflow on page after expanding everything.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow, `horizontal overflow on ${pilot.route}`).toBe(false);

    // Test Tap to expand modal opens & Escape closes
    const expandBtn = page.getByRole('button', { name: 'Tap to expand' }).first();
    await expandBtn.scrollIntoViewIfNeeded();
    await expandBtn.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    // Switch to light theme and confirm diagrams still render cleanly without errors.
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await expect(page.locator('.mermaid-error')).toHaveCount(0);

    expect(errors).toEqual([]);
  });
}
