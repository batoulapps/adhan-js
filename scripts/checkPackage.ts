// Enforce Bun-only tooling hygiene and verify the publishable package surface

import { existsSync } from 'node:fs';

const REQUIRED = [
  'package.json',
  'README.md',
  'LICENSE',
  'CHANGELOG.md',
  'lib/bundles/adhan.esm.js',
  'lib/bundles/adhan.esm.min.js',
  'lib/bundles/adhan.umd.js',
  'lib/bundles/adhan.umd.min.js',
  'lib/cjs/adhan.js',
  'lib/cjs/package.json',
  'lib/types/adhan.d.ts',
];

// Published tarballs must never ship sources, tests, tooling, or caches
const FORBIDDEN_PREFIXES = [
  'src/',
  'test/',
  'scripts/',
  'config/',
  '.github/',
  '.husky/',
  '.vscode/',
  'Shared/',
  'examples/',
  'bun.lock',
];

const errors: string[] = [];

// typescript-eslint 8.x refuses TS 7 and requires TypeScript below 6.1
const tsVersion = (
  JSON.parse(await Bun.file('node_modules/typescript/package.json').text()) as {
    version: string;
  }
).version;
const [tsMajor = 0, tsMinor = 0] = tsVersion.split('.').map(Number);
if (tsMajor > 6 || (tsMajor === 6 && tsMinor >= 1)) {
  errors.push(
    `TypeScript ${tsVersion} is incompatible with typescript-eslint 8.x (requires <6.1.0)`,
  );
}

// Foreign lockfiles and package-manager calls break the Bun-only contract
for (const lock of ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']) {
  if (existsSync(lock)) {
    errors.push(`Remove foreign lockfile: ${lock}`);
  }
}
const tooling = [
  'package.json',
  '.github/workflows/test.yml',
  '.github/workflows/release.yml',
  '.husky/pre-commit',
  '.husky/commit-msg',
  '.husky/pre-push',
];
for (const path of tooling) {
  const text = await Bun.file(path).text();
  if (
    /\b(?:npm|npx|yarn|pnpm)\s+(?:run|ci|install|add|exec|test|build)\b/.test(
      text,
    )
  ) {
    errors.push(`${path}: use Bun instead of npm/yarn/pnpm`);
  }
}

// Validate package exports against the built entrypoints
const pkg = JSON.parse(await Bun.file('package.json').text()) as {
  main?: string;
  module?: string;
  types?: string;
  exports?: Record<string, Record<string, string>>;
};
const entry = pkg.exports?.['.'] ?? {};
for (const key of ['main', 'module', 'types'] as const) {
  if (!pkg[key]) {
    errors.push(`package.json missing ${key}`);
  }
}
for (const condition of ['import', 'require', 'types']) {
  if (!entry[condition]) {
    errors.push(`package.json exports["."] missing ${condition}`);
  }
}

if (existsSync('lib/types/adhan.d.ts')) {
  const dryRun = Bun.spawnSync(['bun', 'pm', 'pack', '--dry-run'], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const output = `${dryRun.stdout.toString()}${dryRun.stderr.toString()}`;
  if (dryRun.exitCode !== 0) {
    errors.push(`bun pm pack --dry-run failed:\n${output}`);
  } else {
    const packed = output
      .split(/\r?\n/)
      .map((line) => /^packed\s+\S+\s+(\S+)$/.exec(line)?.[1])
      .filter((path): path is string => Boolean(path));
    for (const file of REQUIRED) {
      if (!packed.includes(file)) {
        errors.push(`Publish tarball missing ${file}`);
      }
    }
    for (const file of packed) {
      if (FORBIDDEN_PREFIXES.some((prefix) => file.startsWith(prefix))) {
        errors.push(`Publish tarball includes ${file}`);
      }
      if (file.endsWith('.tsbuildinfo')) {
        errors.push(`Publish tarball includes build cache ${file}`);
      }
    }
    console.log(`Checked ${String(packed.length)} packed files`);
  }
}

// Fail the gate on any hygiene or artifact defect
if (errors.length > 0) {
  console.error('✗ Package integrity:');
  for (const error of errors) {
    console.error(`  ${error}`);
  }
  process.exit(1);
}
console.log('✓ Package integrity');
