import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const FAKE_KEY = 'test-fake-gemini-key-0123456789';
const GEMINI_GLOB = '**/generativelanguage.googleapis.com/**';

const MCQ_FIXTURE = {
  questions: Array.from({ length: 5 }, (_, idx) => ({
    id: `q${idx + 1}`,
    question: `Sample security question ${idx + 1}?`,
    options: ['Option A', 'Option B', 'Option C', 'Option D'],
    correctIndex: 0,
    explanation: 'Option A is grounded in the syllabus.',
    syllabusTopic: 'Cryptography',
    difficulty: 'easy',
  })),
};

async function assertNoSeriousViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  if (severe.length > 0) {
    console.error(
      `Axe violations on ${label}:`,
      severe.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.slice(0, 3).map((n) => n.target),
      })),
    );
  }
  expect(severe, `Serious/critical axe violations on ${label}`).toEqual([]);
}

async function applyTheme(page: Page, theme: 'dark' | 'light') {
  await page.addInitScript((pref) => {
    window.localStorage.setItem(
      'bca6:v1:settings',
      JSON.stringify({ schemaVersion: 1, theme: pref, model: 'gemini-3.8-flash', fontScale: 100 }),
    );
  }, theme);
}

for (const theme of ['dark', 'light'] as const) {
  test(`axe scan passes with 0 serious/critical violations in ${theme} theme`, async ({ page }) => {
    test.setTimeout(90_000);
    await applyTheme(page, theme);

    // Home
    await page.goto('/#/');
    await expect(page.getByRole('link', { name: /Continue studying/ })).toBeVisible();
    await assertNoSeriousViolations(page, `Home (${theme})`);

    // Subject
    await page.goto('/#/subject/BCA60117');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await assertNoSeriousViolations(page, `Subject (${theme})`);

    // Module with answers expanded
    await page.goto('/#/subject/BCA60117/module/3');
    await expect(page.locator('.prose-study')).toBeVisible();
    const summaries = page.locator('details.exercise-answer > summary');
    const sCount = await summaries.count();
    for (let i = 0; i < sCount; i += 1) {
      await summaries.nth(i).click();
    }
    const diagrams = page.locator('[data-rendered]');
    for (let i = 0; i < (await diagrams.count()); i += 1) {
      await diagrams.nth(i).scrollIntoViewIfNeeded();
      await expect(diagrams.nth(i)).toHaveAttribute('data-rendered', 'true', { timeout: 10_000 });
    }
    await assertNoSeriousViolations(page, `Module (${theme})`);

    // Project
    await page.goto('/#/project');
    await expect(page.getByRole('heading', { level: 1, name: 'Project-II' })).toBeVisible();
    await assertNoSeriousViolations(page, `Project (${theme})`);

    // Settings
    await page.goto('/#/settings');
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await assertNoSeriousViolations(page, `Settings (${theme})`);

    // Quiz results (mocked)
    await page.evaluate((k) => window.localStorage.setItem('bca6:geminiKey', k), FAKE_KEY);
    await page.route(GEMINI_GLOB, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          candidates: [
            { finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(MCQ_FIXTURE) }] } },
          ],
        }),
      });
    });
    await page.goto('/#/quiz/BCA60117/3?mode=mcq&count=5');
    await expect(page.getByRole('button', { name: 'Submit answer' })).toBeVisible();
    for (let i = 0; i < 5; i += 1) {
      await page.getByText('Option A', { exact: true }).click();
      await page.getByRole('button', { name: 'Submit answer' }).click();
      await page
        .getByRole('button', { name: i === 4 ? 'See results' : 'Next question' })
        .click();
    }
    await expect(page.getByText('Quiz complete')).toBeVisible();
    await assertNoSeriousViolations(page, `Quiz results (${theme})`);
  });
}

test('supports keyboard-only skip link, reduced motion, and 320px 125% text reflow without overflow', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'bca6:v1:settings',
      JSON.stringify({ schemaVersion: 1, theme: 'dark', model: 'gemini-3.8-flash', fontScale: 125 }),
    );
  });

  await page.goto('/#/');
  await expect(page.getByRole('link', { name: /Continue studying/ })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();

  for (const route of ['/#/', '/#/subject/BCA60117', '/#/subject/BCA60117/module/3', '/#/quiz', '/#/project', '/#/settings', '/#/search']) {
    await page.goto(route);
    await expect(page.locator('main')).toBeVisible();
    const overflowInfo = await page.evaluate(() => {
      const sw = document.documentElement.scrollWidth;
      const iw = window.innerWidth;
      if (sw <= iw) return null;
      const offenders: string[] = [];
      document.querySelectorAll('*').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.right > iw + 0.5 && offenders.length < 6) {
          offenders.push(`${el.tagName}.${String(el.className).slice(0, 60)} (right=${Math.round(r.right)})`);
        }
      });
      return { sw, iw, offenders };
    });
    expect(overflowInfo, `Horizontal overflow at 320px / 125% font scale on ${route}`).toBeNull();
  }
});
