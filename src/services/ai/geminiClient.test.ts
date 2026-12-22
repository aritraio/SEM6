import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AiError, generateJson, testConnection } from './geminiClient';

const TestSchema = z.object({ answer: z.string() });
const FAKE_KEY = 'AIzaSyTestSecretKey0000000000000000001234';

function makeGeminiOk(text: string, finishReason = 'STOP') {
  return new Response(
    JSON.stringify({
      candidates: [{ finishReason, content: { parts: [{ text }] } }],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

describe('geminiClient', () => {
  it('throws NO_KEY when key missing and OFFLINE when offline', async () => {
    await expect(
      generateJson({
        model: 'gemini-3.8-flash',
        systemInstruction: 'sys',
        userPrompt: 'usr',
        schema: TestSchema,
        deps: { getKeyImpl: () => null },
      }),
    ).rejects.toMatchObject({ code: 'NO_KEY' });

    await expect(
      generateJson({
        model: 'gemini-3.8-flash',
        systemInstruction: 'sys',
        userPrompt: 'usr',
        schema: TestSchema,
        deps: { getKeyImpl: () => FAKE_KEY, isOnlineImpl: () => false },
      }),
    ).rejects.toMatchObject({ code: 'OFFLINE' });
  });

  it('sends key only in x-goog-api-key header (never URL), omits default temperature, ignores thought parts, and strips json fences', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [
                  { thought: true, text: 'Internal reasoning draft' },
                  { text: '```json\n{"answer":"ok"}\n```' },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const result = await generateJson({
      model: 'gemini-3.8-flash',
      systemInstruction: 'sys',
      userPrompt: 'usr',
      schema: TestSchema,
      deps: { fetchImpl: fetchMock, getKeyImpl: () => FAKE_KEY, isOnlineImpl: () => true },
    });

    expect(result).toEqual({ answer: 'ok' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).not.toContain(FAKE_KEY);
    expect(url).not.toContain('key=');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe(FAKE_KEY);
    const parsedBody = JSON.parse(String(init.body)) as {
      generationConfig: Record<string, unknown>;
    };
    expect(parsedBody.generationConfig.temperature).toBeUndefined();
  });

  it('retries on 429 then succeeds, and never retries on 400 invalid key', async () => {
    const retryMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('rate limited', { status: 429, headers: { 'Retry-After': '0' } }),
      )
      .mockResolvedValueOnce(makeGeminiOk('{"answer":"recovered"}'));

    const ok = await generateJson({
      model: 'gemini-3.8-flash',
      systemInstruction: 'sys',
      userPrompt: 'usr',
      schema: TestSchema,
      deps: {
        fetchImpl: retryMock,
        getKeyImpl: () => FAKE_KEY,
        isOnlineImpl: () => true,
        sleepImpl: async () => {},
      },
    });
    expect(ok).toEqual({ answer: 'recovered' });
    expect(retryMock).toHaveBeenCalledTimes(2);

    const badKeyMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'API_KEY_INVALID' } }), { status: 400 }),
    );
    try {
      await generateJson({
        model: 'gemini-3.8-flash',
        systemInstruction: 'sys',
        userPrompt: 'usr',
        schema: TestSchema,
        deps: { fetchImpl: badKeyMock, getKeyImpl: () => FAKE_KEY, isOnlineImpl: () => true },
      });
      expect.unreachable('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(AiError);
      expect((err as AiError).code).toBe('INVALID_KEY');
      expect((err as AiError).message).not.toContain(FAKE_KEY);
    }
    expect(badKeyMock).toHaveBeenCalledTimes(1);
  });

  it('maps 404, 5xx, SAFETY_BLOCKED, TRUNCATED, malformed JSON, and Zod mismatch', async () => {
    const cases: { res: () => Response; code: string }[] = [
      { res: () => new Response('not found', { status: 404 }), code: 'MODEL_NOT_FOUND' },
      { res: () => new Response('down', { status: 503 }), code: 'SERVER' },
      {
        res: () =>
          new Response(JSON.stringify({ promptFeedback: { blockReason: 'SAFETY' } }), {
            status: 200,
          }),
        code: 'SAFETY_BLOCKED',
      },
      { res: () => makeGeminiOk('{"answer":"cut', 'MAX_TOKENS'), code: 'TRUNCATED' },
      { res: () => makeGeminiOk('not json at all'), code: 'BAD_RESPONSE' },
      { res: () => makeGeminiOk('{"wrong": 123}'), code: 'BAD_RESPONSE' },
    ];

    for (const c of cases) {
      const fetchMock = vi.fn().mockImplementation(async () => c.res());
      await expect(
        generateJson({
          model: 'gemini-3.8-flash',
          systemInstruction: 'sys',
          userPrompt: 'usr',
          schema: TestSchema,
          deps: {
            fetchImpl: fetchMock,
            getKeyImpl: () => FAKE_KEY,
            isOnlineImpl: () => true,
            sleepImpl: async () => {},
          },
        }),
      ).rejects.toMatchObject({ code: c.code });
    }
  });

  it('handles caller abort and timeout cleanly', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      generateJson({
        model: 'gemini-3.8-flash',
        systemInstruction: 'sys',
        userPrompt: 'usr',
        schema: TestSchema,
        signal: controller.signal,
        deps: { fetchImpl: vi.fn(), getKeyImpl: () => FAKE_KEY, isOnlineImpl: () => true },
      }),
    ).rejects.toMatchObject({ code: 'ABORTED' });

    const slowFetch = vi.fn().mockImplementation(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        }),
    );
    await expect(
      generateJson({
        model: 'gemini-3.8-flash',
        systemInstruction: 'sys',
        userPrompt: 'usr',
        schema: TestSchema,
        deps: {
          fetchImpl: slowFetch,
          getKeyImpl: () => FAKE_KEY,
          isOnlineImpl: () => true,
          timeoutMs: 15,
        },
      }),
    ).rejects.toMatchObject({ code: 'TIMEOUT' });
  });

  it('tests connection via GET with header auth and no key in URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ name: 'models/gemini-3.8-flash', displayName: 'Gemini 3.8 Flash' }), {
        status: 200,
      }),
    );
    const res = await testConnection('gemini-3.8-flash', {
      overrideKey: FAKE_KEY,
      deps: { fetchImpl: fetchMock, isOnlineImpl: () => true },
    });
    expect(res).toEqual({ modelId: 'gemini-3.8-flash', displayName: 'Gemini 3.8 Flash' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('GET');
    expect(url).not.toContain(FAKE_KEY);
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe(FAKE_KEY);
  });
});
