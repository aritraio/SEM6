import type { SubjectSlug } from '@/types';

const moduleLoaders = import.meta.glob('./content/**/*.md', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>;

export class ModuleContentNotFoundError extends Error {
  readonly key: string;

  constructor(key: string) {
    super(`Module content not found: ${key}`);
    this.name = 'ModuleContentNotFoundError';
    this.key = key;
  }
}

export function getModuleContentKey(slug: SubjectSlug, n: number): string {
  return `./content/${slug}/m${n}.md`;
}

export function hasModuleContent(slug: SubjectSlug, n: number): boolean {
  return getModuleContentKey(slug, n) in moduleLoaders;
}

export function loadModuleContent(slug: SubjectSlug, n: number): Promise<string> {
  const key = getModuleContentKey(slug, n);
  const loader = moduleLoaders[key];
  if (!loader) {
    return Promise.reject(new ModuleContentNotFoundError(key));
  }
  return loader();
}
