import { describe, expect, it } from 'vitest';
import { bumpVersion, getLatestVersion, isMajorCommitMessage } from './version-core';

describe('version-core', () => {
  it('picks the highest numeric semver tag or falls back to package.json version', () => {
    expect(getLatestVersion([], '1.0.0')).toBe('1.0.0');
    expect(getLatestVersion(['v1.0.2', 'v1.0.10', 'v1.0.9'], '1.0.0')).toBe('1.0.10');
    expect(getLatestVersion(['v1.0.9', 'v2.0.0', 'v1.9.9'], '1.0.0')).toBe('2.0.0');
    expect(getLatestVersion(['not-a-tag', 'v1.0.1'], '1.0.0')).toBe('1.0.1');
    expect(getLatestVersion(['v0.9.0'], '1.0.0')).toBe('1.0.0');
  });

  it('bumps patch, major, and none as expected', () => {
    expect(bumpVersion('1.0.0', 'patch')).toBe('1.0.1');
    expect(bumpVersion('1.0.1', 'patch')).toBe('1.0.2');
    expect(bumpVersion('1.0.9', 'patch')).toBe('1.0.10');
    expect(bumpVersion('1.0.10', 'major')).toBe('2.0.0');
    expect(bumpVersion('2.0.3', 'major')).toBe('3.0.0');
    expect(bumpVersion('2.0.3', 'patch')).toBe('2.0.4');
    expect(bumpVersion('2.0.3', 'none')).toBe('2.0.3');
  });

  it('detects explicit major push markers without false positives', () => {
    expect(isMajorCommitMessage('overhaul entire UI [major]')).toBe(true);
    expect(isMajorCommitMessage('feat: new layout\n\n[MAJOR]')).toBe(true);
    expect(isMajorCommitMessage('feat!: total UI overhaul')).toBe(true);
    expect(isMajorCommitMessage('refactor(ui)!: redesign navigation')).toBe(true);
    expect(isMajorCommitMessage('feat: new cards\n\nBREAKING CHANGE: new layout')).toBe(true);

    expect(isMajorCommitMessage('fix major layout bug on mobile')).toBe(false);
    expect(isMajorCommitMessage('feat: add major subject badge')).toBe(false);
    expect(isMajorCommitMessage('ci: deploy dist to GitHub Pages')).toBe(false);
  });
});
