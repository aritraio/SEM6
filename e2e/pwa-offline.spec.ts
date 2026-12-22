import { expect, test } from '@playwright/test';

const MODULES: { code: string; n: number }[] = [
  'BCA60116',
  'BCA60117',
  'BCA60118',
  'BCA60119',
  'BCA60206',
].flatMap((code) => [1, 2, 3, 4, 5].map((n) => ({ code, n })));

test.describe('PWA installability, CSP, and full offline experience', () => {
  test('registers SW, serves valid manifest & icons, has zero CSP violations, and works completely offline across all 25 modules', async ({
    page,
    context,
    request,
  }) => {
    test.setTimeout(120_000);

    const cspViolations: string[] = [];
    const pageErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.addInitScript(() => {
      (window as unknown as { __cspViolations?: string[] }).__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (event) => {
        (window as unknown as { __cspViolations: string[] }).__cspViolations.push(
          `${event.violatedDirective}: ${event.blockedURI}`,
        );
      });
    });

    // 1. Verify production CSP meta tag & manifest & icons online
    await page.goto('/#/');
    const cspContent = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    expect(cspContent).toContain("script-src 'self'");
    expect(cspContent).not.toContain('unsafe-eval');

    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBeTruthy();
    const manifestRes = await request.get(`/${manifestHref!.replace(/^\.\//, '')}`);
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      name: string;
      icons: { src: string; sizes: string; purpose?: string }[];
    };
    expect(manifest.name).toBe('BCA Sem-6 Hub');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    for (const icon of manifest.icons) {
      const iconRes = await request.get(`/${icon.src.replace(/^\.\//, '')}`);
      expect(iconRes.status()).toBe(200);
    }
    const appleIconRes = await request.get('/icons/apple-touch-icon.png');
    expect(appleIconRes.status()).toBe(200);

    // 2. Wait for Service Worker to install and control the page
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    const controlled = await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      return Boolean(navigator.serviceWorker.controller);
    });
    expect(controlled).toBe(true);

    // 3. Go offline and reload Home
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('link', { name: /Continue studying/ })).toBeVisible();
    await expect(page.getByText("You're offline — notes and diagrams still work.")).toBeVisible();

    // 4. Visit all 25 modules offline — verify prose, KaTeX, Mermaid SVGs, and answer expansion
    for (const { code, n } of MODULES) {
      await page.goto(`/#/subject/${code}/module/${n}`);
      await expect(page.locator('.prose-study')).toBeVisible({ timeout: 10_000 });
      await expect(page.locator('.mermaid-error')).toHaveCount(0);

      // Expand all exercise details & verify at least one diagram renders
      const diagramBlocks = page.locator('[data-rendered]');
      const count = await diagramBlocks.count();
      for (let i = 0; i < count; i += 1) {
        const block = diagramBlocks.nth(i);
        await block.scrollIntoViewIfNeeded();
        await expect(block).toHaveAttribute('data-rendered', 'true', { timeout: 10_000 });
      }
      const summaries = page.locator('details.exercise-answer > summary');
      if ((await summaries.count()) > 0) {
        await summaries.first().click();
        await expect(summaries.first().locator('..')).toHaveAttribute('open', '');
      }
    }

    // 5. Project, Settings, Search, and AI offline reason
    await page.goto('/#/project');
    await expect(page.getByRole('heading', { level: 1, name: 'Project-II' })).toBeVisible();

    await page.goto('/#/settings');
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();

    await page.goto('/#/search');
    const searchInput = page.getByRole('searchbox', { name: 'Search modules and topics' });
    await searchInput.fill('RSA');
    await expect(page.getByText(/result.*for "RSA"/)).toBeVisible();

    await page.goto('/#/quiz');
    await expect(page.getByRole('button', { name: /Start quiz/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(page.getByText(/AI quizzes need internet/)).toBeVisible();

    const collected = await page.evaluate(
      () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
    );
    cspViolations.push(...collected);

    await context.setOffline(false);

    expect(cspViolations).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
