import { DEFAULT_MODEL_ID } from '@/lib/constants';

export interface GeminiModelOption {
  id: string;
  label: string;
  note: string;
}

export const CURATED_MODELS: readonly GeminiModelOption[] = [
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    note: 'Default — fast, balanced quality for MCQs, math, and viva practice.',
  },
  {
    id: 'gemini-2.5-flash-lite',
    label: 'Gemini 2.5 Flash-Lite',
    note: 'Fastest & lightest — great for quick revision quizzes.',
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    note: 'Deeper reasoning for complex cryptography, statistics, and long-answer grading.',
  },
];

export { DEFAULT_MODEL_ID };
