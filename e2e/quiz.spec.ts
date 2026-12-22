import { expect, test, type Page } from '@playwright/test';

const FAKE_KEY = 'test-fake-gemini-key-0123456789';
const GEMINI_GLOB = '**/generativelanguage.googleapis.com/**';

const MCQ_FIXTURE = {
  questions: [
    {
      id: 'q1',
      question: 'Which property ensures data is not modified in transit?',
      options: ['Confidentiality', 'Integrity', 'Availability', 'Scalability'],
      correctIndex: 1,
      explanation: 'Integrity guarantees data remains unaltered.',
      syllabusTopic: 'CIA triad',
      difficulty: 'easy',
    },
    {
      id: 'q2',
      question: 'In RSA, which value is kept secret?',
      options: ['Public exponent e', 'Modulus n', 'Private exponent d', 'Ciphertext C'],
      correctIndex: 2,
      explanation: 'Only the private exponent d and primes p, q stay secret.',
      syllabusTopic: 'RSA',
      difficulty: 'easy',
    },
    {
      id: 'q3',
      question: 'Diffie-Hellman is primarily used for what purpose?',
      options: ['Bulk encryption', 'Key exchange', 'Digital signatures', 'Hashing'],
      correctIndex: 1,
      explanation: 'Diffie-Hellman establishes a shared secret key over an insecure channel.',
      syllabusTopic: 'Diffie-Hellman',
      difficulty: 'medium',
    },
    {
      id: 'q4',
      question: 'Which algorithm is a cryptographic hash function?',
      options: ['AES', 'RSA', 'SHA-256', 'Diffie-Hellman'],
      correctIndex: 2,
      explanation: 'SHA-256 maps arbitrary input to a fixed 256-bit digest.',
      syllabusTopic: 'Hashing',
      difficulty: 'easy',
    },
    {
      id: 'q5',
      question: 'Digital signatures verify sender identity and what else?',
      options: ['Bandwidth', 'Message integrity', 'Compression', 'Anonymity'],
      correctIndex: 1,
      explanation: 'A valid signature proves authenticity and integrity.',
      syllabusTopic: 'Digital signatures',
      difficulty: 'medium',
    },
  ],
};

const MATH_FIXTURE = {
  problem: 'Compute $5^2 \\bmod 7$.',
  marks: 4,
  hint: 'Square 5 to get 25, then divide by 7.',
  expectedSteps: ['Calculate 5 squared = 25', 'Find 25 mod 7 = 4'],
  finalAnswer: '4',
  acceptedAnswers: ['4'],
  tolerance: 0,
  unit: '',
  solution: '$$5^2 = 25 = 3 \\times 7 + 4 \\equiv 4 \\pmod{7}$$',
};

const MATH_GRADE_FIXTURE = {
  verdict: 'incorrect',
  score: 1,
  maxScore: 4,
  feedback: 'Good attempt writing the square, but the remainder mod 7 is wrong.',
  whatWentWell: ['Correctly squared 5 to get 25'],
  mistakes: ['Took remainder 3 instead of 4'],
  missingKeywords: ['Modulo arithmetic'],
  stepsReview: [
    { step: 'Calculate 5 squared = 25', status: 'ok', comment: 'Correct.' },
    { step: 'Find 25 mod 7 = 4', status: 'missing', comment: '25 - 21 = 4, not 3.' },
  ],
  modelAnswer: MATH_FIXTURE.solution,
  tips: ['Verify by multiplying quotient by 7 and adding the remainder.'],
};

const VIVA_FIXTURE = {
  question: 'Differentiate between symmetric and asymmetric cryptography.',
  marks: 5,
  keyPoints: ['Shared vs public/private key', 'Speed', 'Key distribution'],
  rubric: ['2 marks key model', '2 marks speed/use case', '1 mark example'],
  modelAnswer:
    'Symmetric uses one shared key (AES) and is fast; asymmetric uses a key pair (RSA) and eases key distribution.',
};

const VIVA_GRADE_FIXTURE = {
  verdict: 'partially_correct',
  score: 3,
  maxScore: 5,
  feedback: 'Clear contrast of key types. Mention speed trade-offs and examples.',
  whatWentWell: ['Distinguished single key vs key pair'],
  missingKeywords: ['Hybrid encryption', 'AES / RSA examples'],
  modelAnswer: VIVA_FIXTURE.modelAnswer,
  tips: ['Pair every definition with a standard algorithm name.'],
};

function geminiJsonBody(payload: unknown) {
  return {
    candidates: [
      {
        finishReason: 'STOP',
        content: {
          parts: [{ text: JSON.stringify(payload) }],
        },
      },
    ],
  };
}

async function seedKey(page: Page, remember = true) {
  await page.addInitScript(
    ({ key, persist }) => {
      if (persist) {
        window.localStorage.setItem('bca6:geminiKey', key);
        window.sessionStorage.removeItem('bca6:geminiKey:session');
      } else {
        window.sessionStorage.setItem('bca6:geminiKey:session', key);
        window.localStorage.removeItem('bca6:geminiKey');
      }
    },
    { key: FAKE_KEY, persist: remember },
  );
}

test.describe('AI Quizzer & Settings key management', () => {
  test('missing key blocks quiz start and Settings key management persists safely', async ({
    page,
  }) => {
    await page.goto('/#/quiz');
    await expect(page.getByText(/Add your Gemini API key to start practicing/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Start quiz/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await page.getByRole('link', { name: 'Open Settings' }).first().click();
    await expect(page).toHaveURL(/#\/settings$/);

    // Save with Remember ON (default)
    await page.getByLabel('Gemini API key').fill(FAKE_KEY);
    await page.getByRole('button', { name: 'Save key' }).click();
    await expect(page.getByText('API key saved', { exact: true })).toBeVisible();

    const savedInLocal = await page.evaluate(() => window.localStorage.getItem('bca6:geminiKey'));
    expect(savedInLocal).toBe(FAKE_KEY);

    // Reload: masked hint shown, never prefilled when replacing
    await page.reload();
    await expect(page.getByText('test…6789')).toBeVisible();
    await page.getByRole('button', { name: 'Replace key' }).click();
    await expect(page.getByLabel('Gemini API key')).toHaveValue('');

    // Save with Remember OFF -> sessionStorage only
    await page.getByLabel(/Remember on this device/).uncheck();
    await page.getByLabel('Gemini API key').fill(FAKE_KEY);
    await page.getByRole('button', { name: 'Save key' }).click();
    const storageCheck = await page.evaluate(() => ({
      local: window.localStorage.getItem('bca6:geminiKey'),
      session: window.sessionStorage.getItem('bca6:geminiKey:session'),
    }));
    expect(storageCheck.local).toBeNull();
    expect(storageCheck.session).toBe(FAKE_KEY);

    // Export JSON never contains API key
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export data' }).click(),
    ]);
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    const exportedText = Buffer.concat(chunks).toString('utf8');
    expect(exportedText).not.toContain(FAKE_KEY);
    expect(exportedText).not.toContain('geminiKey');
  });

  test('MCQ happy path sends header (not URL key), grounds prompt, shows results & history', async ({
    page,
  }) => {
    await seedKey(page);
    let capturedUrl = '';
    let capturedHeader = '';
    let capturedBody = '';

    await page.route(GEMINI_GLOB, async (route) => {
      capturedUrl = route.request().url();
      capturedHeader = route.request().headers()['x-goog-api-key'] ?? '';
      capturedBody = route.request().postData() ?? '';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(geminiJsonBody(MCQ_FIXTURE)),
      });
    });

    await page.goto('/#/quiz/BCA60117/3?mode=mcq&count=5');
    await expect(page.getByRole('button', { name: 'Submit answer' })).toBeVisible();

    expect(capturedUrl).not.toContain(FAKE_KEY);
    expect(capturedHeader).toBe(FAKE_KEY);
    expect(capturedBody).toContain('Cryptography');

    // Note: options are shuffled client-side, so choose by exact option text.
    const answers = [
      'Integrity',
      'Private exponent d',
      'Key exchange',
      'SHA-256',
      'Availability', // intentional wrong on q5? Wait: q5 option is 'Bandwidth', 'Message integrity', 'Compression', 'Anonymity' -> pick 'Bandwidth'
    ];
    answers[4] = 'Bandwidth';

    for (let i = 0; i < 5; i += 1) {
      await page.getByText(answers[i]!, { exact: true }).click();
      await page.getByRole('button', { name: 'Submit answer' }).click();
      await expect(page.getByText('Why', { exact: true })).toBeVisible();
      const nextLabel = i === 4 ? 'See results' : 'Next question';
      await page.getByRole('button', { name: nextLabel }).click();
    }

    await expect(page.getByText('4/5')).toBeVisible();
    await expect(page.getByText('Nice work!')).toBeVisible();
    await expect(page.getByText('Digital signatures', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: 'New quiz' }).click();
    await expect(page).toHaveURL(/#\/quiz$/);
    await expect(page.getByText('4/5')).toBeVisible();

    await page.reload();
    await expect(page.getByText('4/5')).toBeVisible();
  });

  test('Math determinism skips grader call; wrong answer with working calls grader', async ({
    page,
  }) => {
    await seedKey(page);
    let callCount = 0;

    await page.route(GEMINI_GLOB, async (route) => {
      callCount += 1;
      const body = route.request().postData() ?? '';
      const isGrade = body.includes('<student_answer>');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(geminiJsonBody(isGrade ? MATH_GRADE_FIXTURE : MATH_FIXTURE)),
      });
    });

    // Determinism path: exact answer, empty working -> only 1 generation call, 0 grader calls
    await page.goto('/#/quiz/BCA60117/3?mode=math');
    await page.getByLabel(/Final answer/).fill('4');
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByText('Exact match with the verified answer')).toBeVisible();
    expect(callCount).toBe(1);

    // Wrong answer + working -> calls grader (callCount increments)
    await page.getByRole('button', { name: 'See summary' }).click();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByLabel(/Final answer/)).toBeVisible();
    const beforeWrong = callCount;
    await page.getByLabel(/Your working/).fill('5^2 = 25, remainder 3');
    await page.getByLabel(/Final answer/).fill('3');
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await expect(page.getByText('1/4')).toBeVisible();
    await expect(page.getByText('Modulo arithmetic')).toBeVisible();
    expect(callCount).toBe(beforeWrong + 1);
  });

  test('Viva happy path grades response and shows missing points and model answer', async ({
    page,
  }) => {
    await seedKey(page);

    await page.route(GEMINI_GLOB, async (route) => {
      const body = route.request().postData() ?? '';
      const isGrade = body.includes('<student_answer>');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(geminiJsonBody(isGrade ? VIVA_GRADE_FIXTURE : VIVA_FIXTURE)),
      });
    });

    await page.goto('/#/quiz/BCA60117/3?mode=viva');
    await expect(page.getByText(/Differentiate between symmetric/)).toBeVisible();
    const submit = page.getByRole('button', { name: 'Submit answer' });
    await expect(submit).toBeDisabled();

    await page
      .getByLabel('Your answer')
      .fill('Symmetric cryptography uses one shared secret key, while asymmetric uses a public and private key pair.');
    await expect(submit).toBeEnabled();
    await submit.click();

    await expect(page.getByText('Partially correct')).toBeVisible();
    await expect(page.getByText('3/5')).toBeVisible();
    await expect(page.getByText('Hybrid encryption')).toBeVisible();
    await page.getByText('Model solution / answer').click();
    await expect(page.getByText(/AES/)).toBeVisible();
  });

  test('handles 400, 404, 429 retry, malformed JSON, safety block, offline, and quit confirm', async ({
    page,
    context,
  }) => {
    await seedKey(page);

    let scenario: '400' | '404' | '429-then-ok' | 'safety' | 'malformed' = '400';
    let attempts = 0;

    await page.route(GEMINI_GLOB, async (route) => {
      attempts += 1;
      if (scenario === '400') {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            error: { message: 'API key not valid', status: 'INVALID_ARGUMENT' },
          }),
        });
      } else if (scenario === '404') {
        await route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
      } else if (scenario === '429-then-ok') {
        if (attempts === 1) {
          await route.fulfill({
            status: 429,
            headers: { 'Retry-After': '0' },
            contentType: 'application/json',
            body: '{}',
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(geminiJsonBody(MCQ_FIXTURE)),
        });
      } else if (scenario === 'safety') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            candidates: [{ finishReason: 'SAFETY', content: { parts: [] } }],
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{not-json' }] } }],
          }),
        });
      }
    });

    // 400 invalid key
    await page.goto('/#/quiz/BCA60117/3?mode=mcq&count=5');
    await expect(page.getByText(/API key was rejected/i)).toBeVisible();

    // 404 model not found
    scenario = '404';
    await page.reload();
    await expect(page.getByText(/model isn't available/i)).toBeVisible();

    // 429 retry then success
    scenario = '429-then-ok';
    attempts = 0;
    await page.reload();
    await expect(page.getByRole('button', { name: 'Submit answer' })).toBeVisible();
    expect(attempts).toBeGreaterThanOrEqual(2);

    // Quit confirm aborts without saving an attempt
    await page.getByRole('button', { name: 'Quit quiz' }).click();
    await expect(page.getByRole('dialog', { name: 'Quit this quiz?' })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Quit quiz' }).click();
    await expect(page).toHaveURL(/#\/subject\/BCA60117\/module\/3$/);
    await expect(page.getByRole('heading', { level: 1, name: /Cryptography/ })).toBeVisible();
    const savedAttempts = await page.evaluate(() => {
      const raw = window.localStorage.getItem('bca6:v1:progress');
      return raw ? (JSON.parse(raw).attempts?.length ?? 0) : 0;
    });
    expect(savedAttempts).toBe(0);

    // Safety block
    scenario = 'safety';
    await page.goto('/#/quiz/BCA60117/3?mode=mcq&count=5');
    await page.reload();
    await expect(page.getByText(/response was blocked/i)).toBeVisible();

    // Malformed JSON -> BAD_RESPONSE
    scenario = 'malformed';
    await page.reload();
    await expect(page.getByText(/unexpected format/i)).toBeVisible();

    // Offline disables launcher Start button
    await context.setOffline(true);
    await page.goto('/#/quiz');
    await expect(page.getByRole('button', { name: /Start quiz/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await context.setOffline(false);
  });

  test('launcher supports multi-module selection, question count (5/10/15/20), and timer (60/90/120)', async ({
    page,
  }) => {
    await seedKey(page);
    let capturedBody = '';

    await page.route(GEMINI_GLOB, async (route) => {
      capturedBody = route.request().postData() ?? '';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          geminiJsonBody({
            questions: Array.from({ length: 15 }, (_, idx) => ({
              id: `q${idx + 1}`,
              question: `Question ${idx + 1}?`,
              options: ['Alpha', 'Beta', 'Gamma', 'Delta'],
              correctIndex: 0,
              explanation: 'Alpha is correct.',
              syllabusTopic: `M${idx % 2 === 0 ? 1 : 3}: Topic`,
              difficulty: 'easy',
            })),
          }),
        ),
      });
    });

    await page.goto('/#/quiz?subject=BCA60117&module=1');
    // Defaults: 10 questions, 90s
    await expect(page.getByRole('radio', { name: '10', exact: true })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByRole('radio', { name: '90s', exact: true })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    // Select M3 in addition to M1, choose 15 questions and 120s timer
    await page.getByRole('button', { name: /^M3$/ }).click();
    await expect(page.getByText(/Selected \(2\):/)).toBeVisible();
    await page.getByRole('radio', { name: '15', exact: true }).click();
    await page.getByRole('radio', { name: '120s', exact: true }).click();

    await page.getByRole('button', { name: /Start quiz/ }).click();
    await expect(page).toHaveURL(/#\/quiz\/BCA60117\/1,3\?mode=mcq&time=120&count=15/);
    await expect(page.getByText('MCQ · Question 1 of 15')).toBeVisible();
    await expect(page.getByText('2:00')).toBeVisible();
    const payload = JSON.parse(capturedBody) as {
      systemInstruction: { parts: { text: string }[] };
      contents: { parts: { text: string }[] }[];
      generationConfig: Record<string, unknown>;
    };
    const userText = payload.contents[0]?.parts[0]?.text ?? '';
    const sysText = payload.systemInstruction.parts[0]?.text ?? '';
    expect(userText).toContain('<module number="1"');
    expect(userText).toContain('<module number="3"');
    expect(sysText).toContain('exactly 15 MCQs');
    expect(payload.generationConfig.temperature).toBeUndefined();
  });
});
