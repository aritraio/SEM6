import { expect, test } from '@playwright/test';

const ALL_MODULE_ROUTES: readonly { route: string; title: string }[] = [
  { route: '/#/subject/BCA60116/module/1', title: 'Introduction to E-Commerce' },
  { route: '/#/subject/BCA60116/module/2', title: 'E-Commerce Technologies of WWW' },
  { route: '/#/subject/BCA60116/module/3', title: 'E-Security' },
  { route: '/#/subject/BCA60116/module/4', title: 'Mobile Commerce' },
  { route: '/#/subject/BCA60116/module/5', title: 'E-Payment System' },
  { route: '/#/subject/BCA60117/module/1', title: 'Introduction to Security Trends' },
  { route: '/#/subject/BCA60117/module/2', title: 'Operational and Organizational Security' },
  { route: '/#/subject/BCA60117/module/3', title: 'Cryptography' },
  { route: '/#/subject/BCA60117/module/4', title: 'Authentication and Remote Access' },
  { route: '/#/subject/BCA60117/module/5', title: 'Intrusion Detection Systems' },
  { route: '/#/subject/BCA60118/module/1', title: 'IT Awareness' },
  { route: '/#/subject/BCA60118/module/2', title: 'E-Commerce and Internet Marketing' },
  { route: '/#/subject/BCA60118/module/3', title: 'Introduction to Entrepreneurship' },
  { route: '/#/subject/BCA60118/module/4', title: 'Intellectual Property Rights (IPR)' },
  { route: '/#/subject/BCA60118/module/5', title: 'Digital Entrepreneurship' },
  { route: '/#/subject/BCA60119/module/1', title: 'Introduction to Cloud Computing' },
  { route: '/#/subject/BCA60119/module/2', title: 'Cloud Implementations and Management' },
  { route: '/#/subject/BCA60119/module/3', title: 'Cloud Storage Management' },
  { route: '/#/subject/BCA60119/module/4', title: 'Cloud Programming and Application Models' },
  { route: '/#/subject/BCA60119/module/5', title: 'Cloud Security and Advanced Cloud Concepts' },
  { route: '/#/subject/BCA60206/module/1', title: 'Introduction to Data Analysis' },
  { route: '/#/subject/BCA60206/module/2', title: 'Introduction to Big Data' },
  { route: '/#/subject/BCA60206/module/3', title: 'Big Data Processing' },
  { route: '/#/subject/BCA60206/module/4', title: 'Hadoop Eco System' },
  { route: '/#/subject/BCA60206/module/5', title: 'Visualization and Tools' },
];

const filterRaw = process.env.MODULE_FILTER?.trim();
const SELECTED = filterRaw
  ? ALL_MODULE_ROUTES.filter((item) =>
      filterRaw
        .split(',')
        .map((s) => s.trim())
        .some((tok) => item.route.includes(tok)),
    )
  : ALL_MODULE_ROUTES;

test.describe('content smoke', () => {
  test.setTimeout(180_000);

  test('renders selected modules with math, Mermaid, expanded answers, and zero overflow', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    for (const mod of SELECTED) {
      await page.goto(mod.route);
      await expect(page.getByRole('heading', { level: 1, name: mod.title })).toBeVisible({
        timeout: 15_000,
      });

      const diagrams = page.locator('[data-rendered]');
      await expect(diagrams.first()).toBeAttached({ timeout: 15_000 });
      const diagramCount = await diagrams.count();
      for (let i = 0; i < diagramCount; i += 1) {
        await diagrams.nth(i).scrollIntoViewIfNeeded();
        await expect(diagrams.nth(i)).toHaveAttribute('data-rendered', 'true', {
          timeout: 20_000,
        });
        await expect(diagrams.nth(i).locator('[role="img"] svg')).toBeVisible();
      }
      await expect(page.locator('.mermaid-error')).toHaveCount(0);

      const summaries = page.locator('details.exercise-answer > summary');
      const summaryCount = await summaries.count();
      expect(summaryCount, `exercises in ${mod.route}`).toBeGreaterThanOrEqual(3);
      for (let i = 0; i < summaryCount; i += 1) {
        await summaries.nth(i).click();
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `horizontal overflow on ${mod.route}`).toBe(false);
    }

    expect(errors).toEqual([]);
  });
});
