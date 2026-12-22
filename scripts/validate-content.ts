import fs from 'node:fs';
import path from 'node:path';
import { THEORY_MODULES } from '../src/data/curriculum.ts';
import {
  validateManifest,
  validateModuleMarkdown,
  type ModuleValidationResult,
} from './validator-core.ts';

function parseArgs(argv: string[]): { files: string[]; allowMissing: boolean } {
  const files: string[] = [];
  let allowMissing = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === '--allow-missing') {
      allowMissing = true;
    } else if (arg === '--file') {
      const next = argv[i + 1];
      if (!next) {
        console.error('Error: --file requires a path argument.');
        process.exit(1);
      }
      files.push(path.normalize(next).replace(/\\/g, '/'));
      i += 1;
    } else if (!arg.startsWith('--')) {
      files.push(path.normalize(arg).replace(/\\/g, '/'));
    }
  }

  return { files, allowMissing };
}

function main(): void {
  const { files, allowMissing } = parseArgs(process.argv.slice(2));
  const manifestIssues = validateManifest();
  let totalErrors = manifestIssues.filter((i) => i.level === 'error').length;
  let totalWarnings = manifestIssues.filter((i) => i.level === 'warning').length;

  for (const issue of manifestIssues) {
    console.error(`[${issue.level.toUpperCase()}] manifest (${issue.code}): ${issue.message}`);
  }

  const targets =
    files.length > 0
      ? THEORY_MODULES.filter((m) =>
          files.some((f) => f === m.contentFile || f.endsWith(m.contentFile)),
        )
      : [...THEORY_MODULES];

  if (files.length > 0 && targets.length === 0) {
    console.error(`No curriculum modules matched --file arguments: ${files.join(', ')}`);
    process.exit(1);
  }

  const results: ModuleValidationResult[] = [];
  let missingCount = 0;

  for (const mod of targets) {
    const absPath = path.resolve(mod.contentFile);
    if (!fs.existsSync(absPath)) {
      missingCount += 1;
      if (allowMissing) {
        console.log(`[MISSING (allowed)] ${mod.contentFile} — ${mod.id}: ${mod.title}`);
      } else {
        totalErrors += 1;
        console.error(`[ERROR] ${mod.contentFile} — File is missing.`);
      }
      continue;
    }
    const content = fs.readFileSync(absPath, 'utf8');
    const result = validateModuleMarkdown(mod, content);
    results.push(result);
    totalErrors += result.errors.length;
    totalWarnings += result.warnings.length;

    if (result.errors.length > 0 || result.warnings.length > 0) {
      console.log(`\n${mod.id} (${mod.contentFile}):`);
      for (const err of result.errors) {
        console.error(`  [ERROR ${err.code}] ${err.message}`);
      }
      for (const warn of result.warnings) {
        console.warn(`  [WARN  ${warn.code}] ${warn.message}`);
      }
    }
  }

  console.log('\nModule validation summary:');
  console.log('Module       | Words | Min | Diagrams | Exercises | Errors | Warnings');
  console.log('-------------|-------|-----|----------|-----------|--------|---------');
  for (const r of results) {
    const status = r.errors.length > 0 ? 'FAIL' : r.warnings.length > 0 ? 'WARN' : 'OK';
    console.log(
      `${r.moduleId.padEnd(12)} | ${String(r.words).padStart(5)} | ${String(r.readingMinutes).padStart(3)} | ${String(r.diagrams).padStart(8)} | ${String(r.exercises).padStart(9)} | ${String(r.errors.length).padStart(6)} | ${String(r.warnings.length).padStart(8)}  (${status})`,
    );
  }

  console.log(
    `\nChecked: ${results.length} present, ${missingCount} missing | Errors: ${totalErrors} | Warnings: ${totalWarnings}`,
  );

  if (totalErrors > 0) {
    process.exit(1);
  }
}

main();
