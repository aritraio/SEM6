import { describe, expect, it } from 'vitest';
import { CONTRAST_PAIRS, contrastRatio } from '@/lib/contrast';

describe('WCAG contrast tokens', () => {
  it('computes classic black/white contrast as 21:1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  });

  it.each(CONTRAST_PAIRS)('$name meets minimum contrast ($minRatio:1)', (pair) => {
    const ratio = contrastRatio(pair.foreground, pair.background);
    expect(ratio, `${pair.name} was ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(pair.minRatio);
  });
});
