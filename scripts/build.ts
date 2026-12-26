// Build ESM, CJS, browser bundles, and type declarations

import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const ENTRY = 'src/adhan.ts';
const OUT = 'lib';

// UMD wrapper exposes the CJS bundle to globals, AMD, and CommonJS loaders
const UMD_BANNER = [
  '(function (root, factory) {',
  '  if (typeof module === "object" && typeof module.exports === "object") {',
  '    module.exports = factory();',
  '  } else if (typeof define === "function" && define.amd) {',
  '    define(factory);',
  '  } else {',
  '    root.adhan = factory();',
  '  }',
  '})(typeof globalThis !== "undefined" ? globalThis : this, function () {',
  '  var module = { exports: {} };',
  '  var exports = module.exports;',
].join('\n');

const UMD_FOOTER = 'return module.exports;\n});';

// Surface every Bun diagnostic instead of emitting a broken artifact
function assertBuild(
  result: Awaited<ReturnType<typeof Bun.build>>,
  label: string,
): void {
  if (!result.success) {
    const logs = result.logs.map((log) => log.message).join('\n');
    throw new Error(`${label} build failed:\n${logs}`);
  }
}

async function emit(
  options: Parameters<typeof Bun.build>[0],
  label: string,
): Promise<void> {
  const result = await Bun.build(options);
  assertBuild(result, label);
}

async function build(): Promise<void> {
  rmSync(join(ROOT, OUT), { recursive: true, force: true });

  // Node ESM and CJS target the same source in two module formats
  await emit(
    {
      entrypoints: [ENTRY],
      outdir: join(OUT, 'esm'),
      naming: 'adhan.js',
      format: 'esm',
      target: 'node',
      sourcemap: 'external',
    },
    'esm',
  );
  await emit(
    {
      entrypoints: [ENTRY],
      outdir: join(OUT, 'cjs'),
      naming: 'adhan.js',
      format: 'cjs',
      target: 'node',
      sourcemap: 'external',
    },
    'cjs',
  );
  writeFileSync(
    join(ROOT, OUT, 'cjs', 'package.json'),
    `${JSON.stringify({ type: 'commonjs' })}\n`,
  );

  // Browser bundles omit Node built-ins and ship minified variants
  const browserBase = {
    entrypoints: [ENTRY],
    outdir: join(OUT, 'bundles'),
    target: 'browser' as const,
    sourcemap: 'external' as const,
  };
  await emit(
    { ...browserBase, format: 'esm', naming: 'adhan.esm.js', minify: false },
    'browser esm',
  );
  await emit(
    { ...browserBase, format: 'esm', naming: 'adhan.esm.min.js', minify: true },
    'browser esm min',
  );

  // UMD builds wrap CJS output so script tags expose the global adhan object
  const umdBase = {
    ...browserBase,
    format: 'cjs' as const,
    banner: UMD_BANNER,
    footer: UMD_FOOTER,
  };
  await emit({ ...umdBase, naming: 'adhan.umd.js', minify: false }, 'umd');
  await emit(
    { ...umdBase, naming: 'adhan.umd.min.js', minify: true },
    'umd min',
  );

  // Bun does not emit .d.ts files, so delegate declarations to tsc
  const types = Bun.spawnSync(
    ['bunx', 'tsc', '-b', 'config/tsconfig.types.json'],
    {
      cwd: ROOT,
      stdout: 'inherit',
      stderr: 'inherit',
    },
  );
  if (types.exitCode !== 0) {
    throw new Error(
      `type declaration build failed (${String(types.exitCode)})`,
    );
  }
  console.log('Built lib/esm, lib/cjs, lib/bundles, and lib/types');
}

await build();
