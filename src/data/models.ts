import { DEFAULT_MODEL_ID } from '@/lib/constants';

export interface GeminiModelOption {
  id: string;
  label: string;
  note: string;
}

export const CURATED_MODELS: readonly GeminiModelOption[] = [
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    note: 'Default — latest fast, balanced model for MCQs, math, and viva practice.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    note: 'Fastest & lightest — great for quick revision quizzes and lower quota usage.',
  },
  {
    id: 'gemini-3.6-flash',
    label: 'Gemini 3.6 Flash',
    note: 'Stable previous-gen Flash fallback available on the free tier.',
  },
  {
    id: 'gemini-3.1-pro-preview',
    label: 'Gemini 3.1 Pro (Preview)',
    note: 'Deeper reasoning for complex cryptography, statistics, and long-answer grading.',
  },
];

export { DEFAULT_MODEL_ID };
