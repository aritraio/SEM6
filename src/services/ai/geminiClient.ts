import type { z } from 'zod';
import { getKey } from '@/services/apiKeyStore';

export type AiErrorCode =
  | 'NO_KEY'
  | 'INVALID_KEY'
  | 'MODEL_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'OFFLINE'
  | 'TIMEOUT'
  | 'SERVER'
  | 'SAFETY_BLOCKED'
  | 'TRUNCATED'
  | 'BAD_RESPONSE'
  | 'ABORTED';

export class AiError extends Error {
  readonly code: AiErrorCode;
  readonly retryAfterMs?: number;

  constructor(code: AiErrorCode, message: string, retryAfterMs?: number) {
    super(message);
    this.name = 'AiError';
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

export const AI_ERROR_MESSAGES: Record<AiErrorCode, string> = {
  NO_KEY: 'Add your Gemini API key to start practicing.',
  INVALID_KEY: 'That API key was rejected. Check it in Settings and try again.',
  MODEL_NOT_FOUND: "That model isn't available for your key. Pick another model in Settings.",
  RATE_LIMITED: 'Rate limit reached. Wait a moment, then retry.',
  OFFLINE: "You're offline. AI quizzes need internet — your notes still work.",
  TIMEOUT: 'The request timed out. Check your connection and retry.',
  SERVER: 'Gemini is busy right now. Try again in a moment.',
  SAFETY_BLOCKED: 'The response was blocked. Try again or switch mode.',
  TRUNCATED: 'The response was cut off. Retry to get a complete result.',
  BAD_RESPONSE: 'The AI returned an unexpected format. Retry to regenerate.',
  ABORTED: '',
};

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const REQUEST_TIMEOUT_MS = 45_000;
const MAX_RETRIES = 2;
const MAX_RETRY_AFTER_MS = 10_000;

const BLOCK_FINISH_REASONS = new Set([
  'SAFETY',
  'RECITATION',
  'BLOCKLIST',
  'PROHIBITED_CONTENT',
]);

export interface ClientDeps {
  fetchImpl?: typeof fetch;
  getKeyImpl?: () => string | null;
  isOnlineImpl?: () => boolean;
  sleepImpl?: (ms: number, signal?: AbortSignal) => Promise<void>;
  timeoutMs?: number;
}

export interface GenerateJsonParams<T> {
  model: string;
  systemInstruction: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  responseSchema?: Record<string, unknown>;
  maxOutputTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  deps?: ClientDeps;
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new AiError('ABORTED', AI_ERROR_MESSAGES.ABORTED));
    };
    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

function parseRetryAfter(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(MAX_RETRY_AFTER_MS, Math.round(seconds * 1000));
  }
  const parsedDate = Date.parse(headerValue);
  if (Number.isFinite(parsedDate)) {
    return Math.min(MAX_RETRY_AFTER_MS, Math.max(0, parsedDate - Date.now()));
  }
  return undefined;
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced ? fenced[1]!.trim() : trimmed;
}

function combineSignals(
  callerSignal: AbortSignal | undefined,
  timeoutMs: number,
): { signal: AbortSignal; didTimeout: () => boolean; cleanup: () => void } {
  const controller = new AbortController();
  let timedOut = false;

  const timer = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onCallerAbort = () => {
    controller.abort();
  };

  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      globalThis.clearTimeout(timer);
      callerSignal?.removeEventListener('abort', onCallerAbort);
    },
  };
}

function mapHttpError(status: number, bodyText: string, retryAfterMs?: number): AiError {
  if (status === 404) {
    return new AiError('MODEL_NOT_FOUND', AI_ERROR_MESSAGES.MODEL_NOT_FOUND);
  }
  if (status === 429) {
    return new AiError('RATE_LIMITED', AI_ERROR_MESSAGES.RATE_LIMITED, retryAfterMs);
  }
  if (status === 401 || status === 403) {
    return new AiError('INVALID_KEY', AI_ERROR_MESSAGES.INVALID_KEY);
  }
  if (status === 400) {
    if (/API_KEY_INVALID|api key/i.test(bodyText)) {
      return new AiError('INVALID_KEY', AI_ERROR_MESSAGES.INVALID_KEY);
    }
    return new AiError('BAD_RESPONSE', AI_ERROR_MESSAGES.BAD_RESPONSE);
  }
  if (status >= 500) {
    return new AiError('SERVER', AI_ERROR_MESSAGES.SERVER, retryAfterMs);
  }
  return new AiError('BAD_RESPONSE', AI_ERROR_MESSAGES.BAD_RESPONSE);
}

interface GeminiResponsePayload {
  promptFeedback?: { blockReason?: string };
  candidates?: {
    finishReason?: string;
    content?: {
      parts?: { text?: string; thought?: boolean }[];
    };
  }[];
}

function extractResponseText(payload: GeminiResponsePayload): string {
  if (payload.promptFeedback?.blockReason) {
    throw new AiError('SAFETY_BLOCKED', AI_ERROR_MESSAGES.SAFETY_BLOCKED);
  }
  const candidate = payload.candidates?.[0];
  if (!candidate) {
    throw new AiError('SAFETY_BLOCKED', AI_ERROR_MESSAGES.SAFETY_BLOCKED);
  }
  if (candidate.finishReason && BLOCK_FINISH_REASONS.has(candidate.finishReason)) {
    throw new AiError('SAFETY_BLOCKED', AI_ERROR_MESSAGES.SAFETY_BLOCKED);
  }
  if (candidate.finishReason === 'MAX_TOKENS') {
    throw new AiError('TRUNCATED', AI_ERROR_MESSAGES.TRUNCATED);
  }
  const text = (candidate.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => (typeof p.text === 'string' ? p.text : ''))
    .join('')
    .trim();
  if (!text) {
    throw new AiError('BAD_RESPONSE', AI_ERROR_MESSAGES.BAD_RESPONSE);
  }
  return text;
}

export async function generateJson<T>(params: GenerateJsonParams<T>): Promise<T> {
  const fetchImpl = params.deps?.fetchImpl ?? fetch;
  const keyGetter = params.deps?.getKeyImpl ?? getKey;
  const isOnline =
    params.deps?.isOnlineImpl ??
    (() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const sleep = params.deps?.sleepImpl ?? defaultSleep;
  const timeoutMs = params.deps?.timeoutMs ?? params.timeoutMs ?? REQUEST_TIMEOUT_MS;

  const key = keyGetter();
  if (!key) {
    throw new AiError('NO_KEY', AI_ERROR_MESSAGES.NO_KEY);
  }
  if (!isOnline()) {
    throw new AiError('OFFLINE', AI_ERROR_MESSAGES.OFFLINE);
  }

  const url = `${API_BASE}/${encodeURIComponent(params.model.trim())}:generateContent`;
  const generationConfig: Record<string, unknown> = {
    topP: 0.95,
    maxOutputTokens: params.maxOutputTokens ?? 2048,
    responseMimeType: 'application/json',
  };
  if (params.temperature !== undefined) {
    generationConfig.temperature = params.temperature;
  }
  if (params.responseSchema) {
    generationConfig.responseSchema = params.responseSchema;
  }

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: params.systemInstruction }] },
    contents: [{ role: 'user', parts: [{ text: params.userPrompt }] }],
    generationConfig,
  });

  let lastError: AiError | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    if (params.signal?.aborted) {
      throw new AiError('ABORTED', AI_ERROR_MESSAGES.ABORTED);
    }

    const combined = combineSignals(params.signal, timeoutMs);
    try {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        body,
        signal: combined.signal,
      });

      if (!response.ok) {
        const retryAfterMs = parseRetryAfter(response.headers.get('retry-after'));
        const errText = await response.text().catch(() => '');
        const mapped = mapHttpError(response.status, errText, retryAfterMs);
        const retryable =
          response.status === 429 ||
          response.status === 500 ||
          response.status === 503 ||
          response.status === 504;

        if (retryable && attempt < MAX_RETRIES) {
          lastError = mapped;
          const backoff = retryAfterMs ?? (attempt === 0 ? 1000 : 3000) + Math.floor(Math.random() * 250);
          await sleep(backoff, params.signal);
          continue;
        }
        throw mapped;
      }

      const rawJson = (await response.json()) as GeminiResponsePayload;
      const text = extractResponseText(rawJson);
      const cleaned = stripJsonFences(text);

      let parsed: unknown;
      try {
        parsed = JSON.parse(cleaned) as unknown;
      } catch {
        throw new AiError('BAD_RESPONSE', AI_ERROR_MESSAGES.BAD_RESPONSE);
      }

      const validated = params.schema.safeParse(parsed);
      if (!validated.success) {
        throw new AiError('BAD_RESPONSE', AI_ERROR_MESSAGES.BAD_RESPONSE);
      }
      return validated.data;
    } catch (err) {
      if (err instanceof AiError) {
        throw err;
      }
      if (combined.didTimeout()) {
        throw new AiError('TIMEOUT', AI_ERROR_MESSAGES.TIMEOUT);
      }
      if (params.signal?.aborted) {
        throw new AiError('ABORTED', AI_ERROR_MESSAGES.ABORTED);
      }
      if (!isOnline()) {
        throw new AiError('OFFLINE', AI_ERROR_MESSAGES.OFFLINE);
      }
      if (attempt < MAX_RETRIES) {
        lastError = new AiError('SERVER', AI_ERROR_MESSAGES.SERVER);
        await sleep(attempt === 0 ? 1000 : 3000, params.signal);
        continue;
      }
      throw lastError ?? new AiError('SERVER', AI_ERROR_MESSAGES.SERVER);
    } finally {
      combined.cleanup();
    }
  }

  throw lastError ?? new AiError('SERVER', AI_ERROR_MESSAGES.SERVER);
}

export async function testConnection(
  model: string,
  options?: { overrideKey?: string; signal?: AbortSignal; deps?: ClientDeps },
): Promise<{ modelId: string; displayName: string }> {
  const fetchImpl = options?.deps?.fetchImpl ?? fetch;
  const keyGetter = options?.deps?.getKeyImpl ?? getKey;
  const isOnline =
    options?.deps?.isOnlineImpl ??
    (() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const timeoutMs = options?.deps?.timeoutMs ?? 15_000;

  const key = (options?.overrideKey ?? keyGetter())?.trim();
  if (!key) {
    throw new AiError('NO_KEY', AI_ERROR_MESSAGES.NO_KEY);
  }
  if (!isOnline()) {
    throw new AiError('OFFLINE', AI_ERROR_MESSAGES.OFFLINE);
  }

  const cleanModel = model.trim();
  const url = `${API_BASE}/${encodeURIComponent(cleanModel)}`;
  const combined = combineSignals(options?.signal, timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: {
        'x-goog-api-key': key,
      },
      signal: combined.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw mapHttpError(response.status, errText);
    }

    const data = (await response.json()) as { name?: string; displayName?: string };
    return {
      modelId: cleanModel,
      displayName: data.displayName || cleanModel,
    };
  } catch (err) {
    if (err instanceof AiError) throw err;
    if (combined.didTimeout()) throw new AiError('TIMEOUT', AI_ERROR_MESSAGES.TIMEOUT);
    if (options?.signal?.aborted) throw new AiError('ABORTED', AI_ERROR_MESSAGES.ABORTED);
    if (!isOnline()) throw new AiError('OFFLINE', AI_ERROR_MESSAGES.OFFLINE);
    throw new AiError('SERVER', AI_ERROR_MESSAGES.SERVER);
  } finally {
    combined.cleanup();
  }
}
