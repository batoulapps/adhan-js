// Run every linter with buffered, professional terminal output

import { spawnSync } from 'node:child_process';
interface Check {
  name: string;
  args: string[];
}

const checks: Check[] = [
  {
    name: 'ESLint',
    args: [
      'bunx',
      'eslint',
      '--config',
      'config/eslint.config.ts',
      '--max-warnings=0',
      '.',
    ],
  },
  {
    name: 'Markdownlint',
    args: ['bunx', 'markdownlint-cli2', '--config', 'config/markdownlint.json'],
  },
  {
    name: 'Code rules',
    args: ['bun', './scripts/checkCodeRules.ts'],
  },
  { name: 'Type check', args: ['bun', 'check'] },
  {
    name: 'VS Code settings',
    args: ['bun', './scripts/checkVscodeSettings.ts'],
  },
  { name: 'Docs links', args: ['bun', './scripts/checkDocs.ts'] },
  { name: 'Fixtures', args: ['bun', './scripts/checkFixtures.ts'] },
  { name: 'Format check', args: ['bun', 'fmt', '--check'] },
];

// Warning and info text must fail the gate; errors already set a nonzero status
function hasDiagnostics(output: string): boolean {
  return /\b(warning|info)\b/i.test(output);
}

function runCheck(check: Check): boolean {
  const started = Date.now();
  const result = spawnSync(check.args[0] ?? '', check.args.slice(1), {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const output = `${result.stdout}${result.stderr}`.trim();
  const elapsed = ((Date.now() - started) / 1000).toFixed(2);
  const failed = result.status !== 0 || hasDiagnostics(output);
  const status = failed ? '✗' : '✓';
  console.log(`${status} ${check.name.padEnd(16)} ${elapsed}s`);
  if (failed && output) {
    console.error(output);
  }
  return !failed;
}

console.log('Running linters');
const started = Date.now();
const results = checks.map((check) => ({
  name: check.name,
  ok: runCheck(check),
}));
const failed = results.filter((result) => !result.ok);
const total = ((Date.now() - started) / 1000).toFixed(2);

// Print a compact summary so the terminal ends with a clear result
if (failed.length > 0) {
  console.error(`\nFailed: ${failed.map((result) => result.name).join(', ')}`);
  console.error(`Finished in ${total}s`);
  process.exit(1);
}
console.log(`\nAll ${String(checks.length)} checks passed in ${total}s`);
