import { expect, test } from '@playwright/test';

const FAKE_KEY = 'test-fake-gemini-key-0123456789';
const GEMINI_GLOB = '**/generativelanguage.googleapis.com/**';

const VIVA_Q_FIXTURE = {
  question: 'How does your Smart Library project prevent concurrent double-booking?',
  marks: 5,
  keyPoints: ['Database transaction', 'Unique constraint', 'Row locking'],
  rubric: ['2 marks locking', '2 marks schema constraint', '1 mark edge case'],
  modelAnswer: 'Use a DB transaction with a partial unique index on active loans or row-level locks.',
};

const VIVA_GRADE_FIXTURE = {
  verdict: 'partially_correct',
  score: 4,
  maxScore: 5,
  feedback: 'Strong explanation of transactions; also mention unique constraints.',
  whatWentWell: ['Explained atomic DB transactions'],
  missingKeywords: ['Unique partial index'],
  modelAnswer: VIVA_Q_FIXTURE.modelAnswer,
  tips: ['State the SQL constraint name or isolation level.'],
};

function geminiJsonBody(payload: unknown) {
  return {
    candidates: [
      {
        finishReason: 'STOP',
        content: { parts: [{ text: JSON.stringify(payload) }] },
      },
    ],
  };
}

test.describe('Project-II Hub (BCA68120)', () => {
  test('persists metadata, safe URLs, milestones, overdue chip, work log, expenses, and export', async ({
    page,
  }) => {
    await page.goto('/#/project');
    await expect(page.getByRole('heading', { level: 1, name: 'Project-II' })).toBeVisible();

    // Edit title + problem + budget + guide + repo (valid) + demo (invalid javascript:)
    await page.getByLabel('Project title').fill('Smart Library Manager');
    await page.getByLabel('Problem statement').fill('Manual register causes double-booking of lab books.');
    await page.getByLabel('Project guide').fill('Prof. Sen');
    await page.getByLabel(/Budget \(INR/).fill('2000');
    await page.getByLabel('Repository URL').fill('https://github.com/example/smart-library');
    await expect(page.getByRole('link', { name: /Open repository/ })).toHaveAttribute(
      'href',
      'https://github.com/example/smart-library',
    );
    await page.getByLabel('Live demo URL').fill('javascript:alert(1)');
    await expect(page.getByText(/Shown as plain text/)).toBeVisible();
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);

    // Add objective + tech stack + member
    await page.getByLabel('Objectives').fill('Automate book issue');
    await page.getByLabel('Objectives').press('Enter');
    await page.getByLabel('Tech stack').fill('React');
    await page.getByLabel('Tech stack').press('Enter');
    await page.getByLabel('Member name').fill('Aritra');
    await page.getByLabel('Member role').fill('Frontend Lead');
    await page.getByRole('button', { name: 'Add member' }).click();
    await page.getByLabel('Project title').blur();

    await page.reload();
    await expect(page.getByLabel('Project title')).toHaveValue('Smart Library Manager');
    await expect(page.getByText('Automate book issue')).toBeVisible();
    await expect(page.getByText('Aritra')).toBeVisible();

    // Milestones: seed past due date on first milestone to check overdue chip
    await page.evaluate(() => {
      const raw = window.localStorage.getItem('bca6:v1:project');
      if (!raw) return;
      const data = JSON.parse(raw);
      data.milestones[0].due = '2020-01-15';
      window.localStorage.setItem('bca6:v1:project', JSON.stringify(data));
    });
    await page.goto('/#/project?tab=milestones');
    await page.reload();
    await expect(page.getByText(/Overdue · 15 Jan/)).toBeVisible();

    // Cycle first milestone todo -> doing -> done
    const cycleBtn = page.getByRole('button', { name: /Team formation & role charter: To do/ });
    await cycleBtn.click();
    await page.getByRole('button', { name: /Team formation & role charter: In progress/ }).click();
    await expect(page.getByText('1 of 13 milestones')).toBeVisible();
    await expect(page.getByText(/Overdue · 15 Jan/)).toHaveCount(0);

    // Add custom milestone and delete it
    await page.getByRole('button', { name: 'Add milestone' }).click();
    await page.getByLabel('Title', { exact: true }).fill('Staging load test');
    await page.getByRole('button', { name: 'Save milestone' }).click();
    await expect(page.getByText('1 of 14 milestones')).toBeVisible();
    await page.getByRole('button', { name: /Expand notes for Staging load test/ }).click();
    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText('1 of 13 milestones')).toBeVisible();

    // Verify Home reflects milestone progress
    await page.goto('/#/');
    await expect(page.getByText('1 of 13 milestones')).toBeVisible();

    // Work Log tab
    await page.goto('/#/project?tab=log');
    await page.getByRole('button', { name: 'Add entry' }).click();
    await page.getByLabel('Minutes (optional)').fill('90');
    await page.getByLabel('Done').fill('Built login UI');
    await page.getByRole('button', { name: 'Save entry' }).click();
    await expect(page.getByText('Built login UI')).toBeVisible();
    await expect(page.getByText('1h 30m').first()).toBeVisible();

    // Expenses tab
    await page.goto('/#/project?tab=expenses');
    await page.getByLabel('Item').fill('Final report printing');
    await page.getByLabel('Amount (INR)').fill('500');
    await page.getByRole('button', { name: 'Add expense' }).click();
    await expect(page.getByText('₹500').first()).toBeVisible();
    await expect(page.getByText('₹1,500')).toBeVisible();

    // Export in Settings includes project data
    await page.goto('/#/settings');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export data' }).click(),
    ]);
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    expect(parsed.project.title).toBe('Smart Library Manager');
    expect(parsed.project.expenses[0].amount).toBe(500);
    expect(parsed.project.workLog[0].done).toBe('Built login UI');
  });

  test('supports offline viva kit, mocked AI Viva Simulator, and avoids overflow with long text', async ({
    page,
    context,
  }) => {
    await page.addInitScript((key) => {
      window.localStorage.setItem('bca6:geminiKey', key);
    }, FAKE_KEY);

    let capturedBody = '';
    await page.route(GEMINI_GLOB, async (route) => {
      const body = route.request().postData() ?? '';
      capturedBody = body;
      const isGrade = body.includes('<student_answer>');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(geminiJsonBody(isGrade ? VIVA_GRADE_FIXTURE : VIVA_Q_FIXTURE)),
      });
    });

    await page.goto('/#/project');
    await page.getByLabel('Project title').fill('SmartLibraryLongUnbrokenIdentifier_' + 'X'.repeat(80));
    await page.getByLabel('Project title').blur();

    // Long unbroken text causes zero horizontal overflow
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    // Viva Prep tab
    await page.goto('/#/project?tab=viva');
    await expect(page.getByText('Offline BCA Viva Kit')).toBeVisible();
    await page.getByText(/Why did you choose this problem statement/).click();
    await expect(page.getByText(/Lead with the concrete gap/)).toBeVisible();

    await page.getByRole('button', { name: 'Architecture' }).click();
    await page.getByRole('button', { name: 'Ask viva question' }).click();
    await expect(page.getByText(/concurrent double-booking/)).toBeVisible();
    expect(capturedBody).toContain('SmartLibraryLongUnbrokenIdentifier_');

    await page
      .getByLabel('Your answer')
      .fill('We wrap booking checks inside a database transaction so two requests cannot reserve the same copy.');
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByText('4/5').first()).toBeVisible();
    await expect(page.getByText('Unique partial index').first()).toBeVisible();
    await expect(page.getByText(/Saved viva practice \(1\)/)).toBeVisible();

    // Static kit still works offline
    await context.setOffline(true);
    await page.getByText(/Walk us through your system architecture/).click();
    await expect(page.getByText(/primary\/foreign keys/)).toBeVisible();
    await expect(page.getByText(/use the Offline BCA Viva Kit/)).toBeVisible();
    await context.setOffline(false);
  });
});
