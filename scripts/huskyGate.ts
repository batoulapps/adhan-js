// Enforce fast staged checks on commit and full verification on push

import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const SECRET_PATTERNS =
  /-----BEGIN [A-Z ]*PRIVATE KEY-----|"private_key"\s*:|"client_secret"\s*:/;

interface Check {
  name: string;
  args: string[];
}

function run(args: string[]): { code: number; output: string } {
  const result = spawnSync(args[0] ?? '', args.slice(1), {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const output = `${result.stdout}${result.stderr}`.trim();
  return { code: result.status ?? 1, output };
}

// Return staged paths matching a git pathspec for scoped checks
function stagedFiles(filter: string): string[] {
  const result = run([
    'git',
    'diff',
    '--cached',
    '--name-only',
    '--diff-filter=ACMR',
    '--',
    filter,
  ]);
  return result.output.split(/\r?\n/).filter(Boolean);
}

function checkStagedSecrets(): boolean {
  const diff = run(['git', 'diff', '--cached', '-U0']);
  const added = diff.output
    .split(/\r?\n/)
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'));
  for (const line of added) {
    if (SECRET_PATTERNS.test(line)) {
      console.error('Blocked: possible secret in staged changes');
      return false;
    }
  }
  return true;
}

function checkTrackedSecrets(): boolean {
  const result = run([
    'git',
    'grep',
    '-I',
    '-l',
    '-E',
    SECRET_PATTERNS.source,
    'HEAD',
  ]);
  if (result.code === 0) {
    console.error(
      `Blocked: possible secret in tracked files:\n${result.output}`,
    );
    return false;
  }
  return true;
}

// Resolve the push range so --no-verify commits are still checked
function pushBase(): string {
  const upstream = run(['git', 'rev-parse', '--abbrev-ref', '@{u}']);
  if (upstream.code === 0 && upstream.output) {
    return `${upstream.output.split(' ')[0]}..HEAD`;
  }
  const mergeBase = run(['git', 'merge-base', 'HEAD', 'develop']);
  if (mergeBase.code === 0 && mergeBase.output) {
    return `${mergeBase.output}..HEAD`;
  }
  return 'HEAD~1..HEAD';
}

function checkRangeMessages(range: string): boolean {
  const result = run(['git', 'log', '--format=%B%x00', range]);
  const messages = result.output
    .split('\0')
    .map((m) => m.trim())
    .filter(Boolean);
  let ok = true;
  const file = join(tmpdir(), 'adhan-commit-message.txt');
  for (const message of messages) {
    writeFileSync(file, message);
    const check = run(['bun', './scripts/checkCommitMessage.ts', file]);
    rmSync(file, { force: true });
    if (check.code !== 0) {
      console.error(check.output);
      ok = false;
    }
  }
  return ok;
}

function execute(checks: Check[]): boolean {
  let ok = true;
  for (const check of checks) {
    const { code, output } = run(check.args);
    if (code === 0 && !/\b(warning|info)\b/i.test(output)) {
      console.log(`✓ ${check.name}`);
      continue;
    }
    ok = false;
    console.error(`✗ ${check.name}`);
    if (output) {
      console.error(output);
    }
  }
  return ok;
}

// Fast commit gate formats staged files and checks only changed files
function commitMode(): boolean {
  if (!checkStagedSecrets()) {
    return false;
  }
  const format = run(['bun', 'fmt', '--staged']);
  if (format.code !== 0) {
    console.error('✗ Format staged files');
    console.error(format.output);
    return false;
  }
  console.log('✓ Format staged files');
  const ts = stagedFiles('*.ts');
  const md = stagedFiles('*.md');
  const checks: Check[] = [];
  if (ts.length > 0) {
    checks.push({
      name: 'ESLint staged TypeScript',
      args: [
        'bunx',
        'eslint',
        '--config',
        'config/eslint.config.ts',
        '--max-warnings=0',
        ...ts,
      ],
    });
    checks.push({
      name: 'Code rules staged TypeScript',
      args: ['bun', './scripts/checkCodeRules.ts', ...ts],
    });
  }
  if (md.length > 0) {
    checks.push({
      name: 'Markdownlint staged docs',
      args: [
        'bunx',
        'markdownlint-cli2',
        '--config',
        'config/markdownlint.json',
        ...md,
      ],
    });
  }

  // Validate workspace settings when the .vscode folder is part of the commit
  const settings = stagedFiles('.vscode/settings.json');
  if (settings.length > 0) {
    checks.push({
      name: 'VS Code settings',
      args: ['bun', './scripts/checkVscodeSettings.ts'],
    });
  }

  // Check knowledge links and fixtures only when their inputs change
  if (ts.length > 0 || md.length > 0) {
    checks.push({
      name: 'Docs links',
      args: ['bun', './scripts/checkDocs.ts'],
    });
  }
  if (stagedFiles('Shared/Times/*.json').length > 0) {
    checks.push({
      name: 'Fixtures',
      args: ['bun', './scripts/checkFixtures.ts'],
    });
  }
  checks.push({ name: 'Type check', args: ['bun', 'check'] });
  return execute(checks);
}

// Full push gate verifies the whole codebase and tracked history
function pushMode(): boolean {
  const started = Date.now();
  if (!checkTrackedSecrets() || !checkRangeMessages(pushBase())) {
    return false;
  }

  // Package integrity runs after Build so tarball contents are checked
  const checks: Check[] = [
    { name: 'Full lint', args: ['bun', 'lint'] },
    { name: 'Type check', args: ['bun', 'check'] },
    { name: 'Format check', args: ['bun', 'fmt', '--check'] },
    { name: 'Code rules', args: ['bun', './scripts/checkCodeRules.ts'] },
    { name: 'Tests', args: ['bun', 'test'] },

    // Build and package checks verify the exact publishable output
    { name: 'Build', args: ['bun', 'run', 'build'] },
    { name: 'Package integrity', args: ['bun', './scripts/checkPackage.ts'] },
  ];
  const ok = execute(checks);
  console.log(`Elapsed: ${((Date.now() - started) / 1000).toFixed(1)}s`);
  return ok;
}

const mode = process.argv[2] ?? 'commit';
const passed = mode === 'push' ? pushMode() : commitMode();
if (!passed) {
  process.exit(1);
}
