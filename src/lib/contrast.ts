export interface ThemePalette {
  bg: string;
  surface: string;
  surface2: string;
  line: string;
  fg: string;
  muted: string;
  accent: string;
  accentSolid: string;
  accentOnSolid: string;
  success: string;
  warning: string;
  danger: string;
  ring: string;
}

export const DARK_PALETTE: ThemePalette = {
  bg: '#0B0F19',
  surface: '#131B2E',
  surface2: '#1A2338',
  line: '#263248',
  fg: '#F1F5F9',
  muted: '#94A3B8',
  accent: '#818CF8',
  accentSolid: '#4F46E5',
  accentOnSolid: '#FFFFFF',
  success: '#6EE7B7',
  warning: '#FCD34D',
  danger: '#FDA4AF',
  ring: '#818CF8',
};

export const LIGHT_PALETTE: ThemePalette = {
  bg: '#FAF9F6',
  surface: '#FFFFFF',
  surface2: '#F3F1EB',
  line: '#E2E8F0',
  fg: '#0F172A',
  muted: '#475569',
  accent: '#4338CA',
  accentSolid: '#4F46E5',
  accentOnSolid: '#FFFFFF',
  success: '#047857',
  warning: '#B45309',
  danger: '#BE123C',
  ring: '#4338CA',
};

export const FIXED_HUES = {
  indigo: '#6366F1',
  indigoSolid: '#4F46E5',
  emerald: '#10B981',
  amber: '#F59E0B',
  rose: '#F43F5E',
} as const;

export interface ContrastPair {
  name: string;
  foreground: string;
  background: string;
  minRatio: number;
  kind: 'text' | 'ui';
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function linearize(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(foreground);
  const l2 = relativeLuminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Alpha-composite a foreground hex color over an opaque background hex color. */
export function compositeHex(foreground: string, background: string, alpha: number): string {
  const [fr, fg, fb] = hexToRgb(foreground);
  const [br, bg, bb] = hexToRgb(background);
  const r = Math.round(fr * alpha + br * (1 - alpha));
  const g = Math.round(fg * alpha + bg * (1 - alpha));
  const b = Math.round(fb * alpha + bb * (1 - alpha));
  return (
    '#' +
    [r, g, b]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function buildPalettePairs(label: string, p: ThemePalette): ContrastPair[] {
  const calloutFormulaBg = compositeHex(FIXED_HUES.amber, p.surface, 0.1);
  const calloutTipBg = compositeHex(FIXED_HUES.indigo, p.surface, 0.1);
  const calloutWarningBg = compositeHex(FIXED_HUES.rose, p.surface, 0.1);
  const chipSuccessBg = compositeHex(FIXED_HUES.emerald, p.surface, 0.12);
  const chipAccentBg = compositeHex(FIXED_HUES.indigo, p.surface, 0.12);
  const chipWarningBg = compositeHex(FIXED_HUES.amber, p.surface, 0.12);
  const chipDangerBg = compositeHex(FIXED_HUES.rose, p.surface, 0.12);

  return [
    { name: `${label}: fg on bg`, foreground: p.fg, background: p.bg, minRatio: 4.5, kind: 'text' },
    {
      name: `${label}: fg on surface`,
      foreground: p.fg,
      background: p.surface,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: fg on surface-2`,
      foreground: p.fg,
      background: p.surface2,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: muted on bg`,
      foreground: p.muted,
      background: p.bg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: muted on surface`,
      foreground: p.muted,
      background: p.surface,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: muted on surface-2`,
      foreground: p.muted,
      background: p.surface2,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: accent on bg`,
      foreground: p.accent,
      background: p.bg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: accent on surface`,
      foreground: p.accent,
      background: p.surface,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: accent on surface-2`,
      foreground: p.accent,
      background: p.surface2,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: accent-on-solid on accent-solid`,
      foreground: p.accentOnSolid,
      background: p.accentSolid,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: success on bg`,
      foreground: p.success,
      background: p.bg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: success on surface`,
      foreground: p.success,
      background: p.surface,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: success on success chip`,
      foreground: p.success,
      background: chipSuccessBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: warning on bg`,
      foreground: p.warning,
      background: p.bg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: warning on surface`,
      foreground: p.warning,
      background: p.surface,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: warning on formula callout`,
      foreground: p.warning,
      background: calloutFormulaBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: warning on warning chip`,
      foreground: p.warning,
      background: chipWarningBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: danger on bg`,
      foreground: p.danger,
      background: p.bg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: danger on surface`,
      foreground: p.danger,
      background: p.surface,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: danger on warning(rose) callout`,
      foreground: p.danger,
      background: calloutWarningBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: danger on danger chip`,
      foreground: p.danger,
      background: chipDangerBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: accent on exam-tip callout`,
      foreground: p.accent,
      background: calloutTipBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: accent on accent chip`,
      foreground: p.accent,
      background: chipAccentBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: fg on formula callout`,
      foreground: p.fg,
      background: calloutFormulaBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: fg on exam-tip callout`,
      foreground: p.fg,
      background: calloutTipBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: fg on warning(rose) callout`,
      foreground: p.fg,
      background: calloutWarningBg,
      minRatio: 4.5,
      kind: 'text',
    },
    {
      name: `${label}: focus ring on bg`,
      foreground: p.ring,
      background: p.bg,
      minRatio: 3.0,
      kind: 'ui',
    },
    {
      name: `${label}: focus ring on surface`,
      foreground: p.ring,
      background: p.surface,
      minRatio: 3.0,
      kind: 'ui',
    },
    {
      name: `${label}: accent-solid fill on bg`,
      foreground: p.accentSolid,
      background: p.bg,
      minRatio: 3.0,
      kind: 'ui',
    },
  ];
}

export const CONTRAST_PAIRS: ContrastPair[] = [
  ...buildPalettePairs('dark', DARK_PALETTE),
  ...buildPalettePairs('light', LIGHT_PALETTE),
];
