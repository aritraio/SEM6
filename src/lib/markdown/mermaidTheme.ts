import type { ResolvedTheme } from '@/types';

export function getMermaidThemeVariables(resolvedTheme: ResolvedTheme): Record<string, string | boolean> {
  if (resolvedTheme === 'dark') {
    return {
      darkMode: true,
      background: '#131B2E',
      mainBkg: '#1A2338',
      primaryColor: '#1A2338',
      primaryTextColor: '#F1F5F9',
      primaryBorderColor: '#4F46E5',
      secondaryColor: '#131B2E',
      secondaryTextColor: '#F1F5F9',
      secondaryBorderColor: '#6366F1',
      tertiaryColor: '#0B0F19',
      tertiaryTextColor: '#F1F5F9',
      tertiaryBorderColor: '#263248',
      lineColor: '#94A3B8',
      textColor: '#F1F5F9',
      clusterBkg: '#131B2E',
      clusterBorder: '#263248',
      edgeLabelBackground: '#131B2E',
      titleColor: '#F1F5F9',
      nodeTextColor: '#F1F5F9',
      actorBkg: '#1A2338',
      actorBorder: '#4F46E5',
      actorTextColor: '#F1F5F9',
      actorLineColor: '#94A3B8',
      signalColor: '#94A3B8',
      signalTextColor: '#F1F5F9',
      labelBoxBkgColor: '#1A2338',
      labelBoxBorderColor: '#263248',
      labelTextColor: '#F1F5F9',
      noteBkgColor: '#1A2338',
      noteBorderColor: '#F59E0B',
      noteTextColor: '#F1F5F9',
    };
  }

  return {
    darkMode: false,
    background: '#FFFFFF',
    mainBkg: '#F3F1EB',
    primaryColor: '#F3F1EB',
    primaryTextColor: '#0F172A',
    primaryBorderColor: '#4F46E5',
    secondaryColor: '#FFFFFF',
    secondaryTextColor: '#0F172A',
    secondaryBorderColor: '#4338CA',
    tertiaryColor: '#FAF9F6',
    tertiaryTextColor: '#0F172A',
    tertiaryBorderColor: '#CBD5E1',
    lineColor: '#475569',
    textColor: '#0F172A',
    clusterBkg: '#FAF9F6',
    clusterBorder: '#CBD5E1',
    edgeLabelBackground: '#FFFFFF',
    titleColor: '#0F172A',
    nodeTextColor: '#0F172A',
    actorBkg: '#F3F1EB',
    actorBorder: '#4F46E5',
    actorTextColor: '#0F172A',
    actorLineColor: '#475569',
    signalColor: '#475569',
    signalTextColor: '#0F172A',
    labelBoxBkgColor: '#F3F1EB',
    labelBoxBorderColor: '#CBD5E1',
    labelTextColor: '#0F172A',
    noteBkgColor: '#FEF3C7',
    noteBorderColor: '#B45309',
    noteTextColor: '#0F172A',
  };
}

export function extractMermaidAccMeta(code: string): {
  title?: string;
  description?: string;
} {
  const titleMatch = /^\s*accTitle\s*:\s*(.+)$/m.exec(code);
  const descrMatch = /^\s*accDescr\s*:\s*(.+)$/m.exec(code);
  return {
    title: titleMatch?.[1]?.trim(),
    description: descrMatch?.[1]?.trim(),
  };
}

/**
 * Safely parses an SVG string with DOMParser and mounts it into `container`
 * using DOM nodes instead of raw HTML string injection.
 */
export function mountSafeSvg(container: HTMLElement, svgMarkup: string): boolean {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
  if (doc.querySelector('parsererror')) {
    return false;
  }
  const root = doc.documentElement;
  if (!root || root.tagName.toLowerCase() !== 'svg') {
    return false;
  }

  // Defensive strip of script nodes and inline event handler attributes.
  root.querySelectorAll('script').forEach((node) => node.remove());
  const all = [root, ...Array.from(root.querySelectorAll('*'))];
  for (const el of all) {
    for (const attr of Array.from(el.attributes)) {
      if (/^on/i.test(attr.name)) {
        el.removeAttribute(attr.name);
      }
      if (
        (attr.name === 'href' || attr.name === 'xlink:href') &&
        /^\s*javascript:/i.test(attr.value)
      ) {
        el.removeAttribute(attr.name);
      }
    }
  }

  // The surrounding MermaidBlock / DiagramModal provides role="img" and aria-label.
  root.removeAttribute('role');
  root.removeAttribute('aria-roledescription');
  root.setAttribute('aria-hidden', 'true');

  const imported = document.importNode(root, true);
  container.replaceChildren(imported);
  return true;
}
