import type { ResolvedTheme } from '@/types';
import { getMermaidThemeVariables } from './mermaidTheme';

type MermaidModule = typeof import('mermaid')['default'];

const svgCache = new Map<string, string>();
let mermaidPromise: Promise<MermaidModule> | null = null;
let initializedTheme: ResolvedTheme | null = null;
let renderQueue: Promise<unknown> = Promise.resolve();
let renderSeq = 0;

function loadMermaid(): Promise<MermaidModule> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((mod) => mod.default);
  }
  return mermaidPromise;
}

export function getCachedMermaidSvg(code: string, theme: ResolvedTheme): string | null {
  return svgCache.get(`${theme}::${code}`) ?? null;
}

export function enqueueMermaidRender(
  code: string,
  theme: ResolvedTheme,
  uniqueId: string,
): Promise<string> {
  const cacheKey = `${theme}::${code}`;
  const cached = svgCache.get(cacheKey);
  if (cached) {
    return Promise.resolve(cached);
  }

  const job = renderQueue.then(async () => {
    const again = svgCache.get(cacheKey);
    if (again) return again;

    const mermaid = await loadMermaid();
    if (initializedTheme !== theme) {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        themeVariables: getMermaidThemeVariables(theme),
        fontFamily: '"Plus Jakarta Sans Variable", ui-sans-serif, system-ui, sans-serif',
        flowchart: {
          useMaxWidth: true,
          curve: 'basis',
        },
      });
      initializedTheme = theme;
    }

    renderSeq += 1;
    const renderId = `mmd-${uniqueId}-${renderSeq}`;
    try {
      const { svg } = await mermaid.render(renderId, code);
      svgCache.set(cacheKey, svg);
      return svg;
    } finally {
      document.getElementById(`d${renderId}`)?.remove();
    }
  });

  renderQueue = job.catch(() => undefined);
  return job;
}

export function resetMermaidCacheForTests(): void {
  svgCache.clear();
  mermaidPromise = null;
  initializedTheme = null;
  renderQueue = Promise.resolve();
}
