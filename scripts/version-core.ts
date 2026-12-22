export type VersionBump = 'patch' | 'major' | 'none';
export type SemverTuple = readonly [number, number, number];

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)$/;
const MAJOR_TAG_RE = /\[major\]/i;
const BREAKING_RE = /BREAKING CHANGE/i;
const BANG_HEADER_RE = /^[a-z]+(?:\([^)]+\))?!:/im;

export function parseSemver(raw: string): SemverTuple | null {
  const match = SEMVER_RE.exec(raw.trim());
  if (!match) return null;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor) || !Number.isSafeInteger(patch)) {
    return null;
  }
  return [major, minor, patch];
}

export function formatSemver([major, minor, patch]: SemverTuple): string {
  return `${major}.${minor}.${patch}`;
}

export function compareSemver(a: SemverTuple, b: SemverTuple): number {
  if (a[0] !== b[0]) return a[0] - b[0];
  if (a[1] !== b[1]) return a[1] - b[1];
  return a[2] - b[2];
}

export function getLatestVersion(tags: readonly string[], fallback: string): string {
  let latest = parseSemver(fallback);
  if (!latest) {
    throw new Error(`Invalid fallback semver: ${fallback}`);
  }
  for (const tag of tags) {
    const parsed = parseSemver(tag);
    if (parsed && compareSemver(parsed, latest) > 0) {
      latest = parsed;
    }
  }
  return formatSemver(latest);
}

export function isMajorCommitMessage(message: string): boolean {
  return MAJOR_TAG_RE.test(message) || BREAKING_RE.test(message) || BANG_HEADER_RE.test(message);
}

export function bumpVersion(current: string, bump: VersionBump): string {
  const parsed = parseSemver(current);
  if (!parsed) {
    throw new Error(`Invalid current semver: ${current}`);
  }
  const [major, minor, patch] = parsed;
  if (bump === 'none') return formatSemver(parsed);
  if (bump === 'major') return `${major + 1}.0.0`;
  return `${major}.${minor}.${patch + 1}`;
}
