import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bumpVersion, getLatestVersion, isMajorCommitMessage, type VersionBump } from './version-core';

const ZERO_SHA = '0000000000000000000000000000000000000000';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function runGit(args: string[]): string {
  return execFileSync('git', args, { cwd: rootDir, encoding: 'utf8' }).trim();
}

function readPackageVersion(): string {
  const pkgPath = path.join(rootDir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version: string };
  return pkg.version;
}

function readVersionTags(): string[] {
  const out = runGit(['tag', '-l', 'v[0-9]*.[0-9]*.[0-9]*']);
  return out ? out.split('\n').filter(Boolean) : [];
}

function readPushCommitMessages(beforeSha: string | undefined): string {
  const cleanBefore = beforeSha?.trim();
  if (cleanBefore && cleanBefore !== ZERO_SHA) {
    try {
      execFileSync('git', ['cat-file', '-e', `${cleanBefore}^{commit}`], {
        cwd: rootDir,
        stdio: 'ignore',
      });
      return runGit(['log', '--format=%B', `${cleanBefore}..HEAD`]);
    } catch {
      // Fall through to HEAD if beforeSha is unavailable (e.g. force push).
    }
  }
  return runGit(['log', '-1', '--format=%B', 'HEAD']);
}

function resolveBump(): VersionBump {
  const eventName = process.env.EVENT_NAME?.trim();
  if (eventName === 'workflow_dispatch') {
    const requested = process.env.VERSION_BUMP?.trim();
    if (requested === 'major' || requested === 'patch' || requested === 'none') {
      return requested;
    }
    return 'none';
  }

  const messages = readPushCommitMessages(process.env.BEFORE_SHA);
  return isMajorCommitMessage(messages) ? 'major' : 'patch';
}

const current = getLatestVersion(readVersionTags(), readPackageVersion());
const bump = resolveBump();
const next = bumpVersion(current, bump);
const shouldTag = bump !== 'none';

const output = `version=${next}\nshould_tag=${shouldTag}\n`;
const githubOutputPath = process.env.GITHUB_OUTPUT;
if (githubOutputPath) {
  fs.appendFileSync(githubOutputPath, output, 'utf8');
}
process.stdout.write(`Current: ${current} | Bump: ${bump} | Next: ${next} | Tag: ${shouldTag}\n`);
