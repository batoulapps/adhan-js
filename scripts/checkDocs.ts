// Validate knowledge-base references and relative documentation links

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// Gather tracked files so stale or local-only paths never pass silently
function tracked(pattern: string): string[] {
  return spawnSync('git', ['ls-files', pattern], { encoding: 'utf8' })
    .stdout.split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

const errors: string[] = [];
let checked = 0;

// Code comments link to exact lines in the centralized knowledge docs
for (const path of tracked('*.ts')) {
  const lines = (await Bun.file(path).text()).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const match = /docs\/knowledge\/([a-zA-Z0-9_-]+\.md):(\d+)/.exec(
      lines[i] ?? '',
    );
    if (!match) {
      continue;
    }
    const [, name, rawLine] = match;
    if (!name || !rawLine) {
      continue;
    }
    const doc = `docs/knowledge/${name}`;
    checked++;
    if (!existsSync(doc)) {
      errors.push(`${path}:${String(i + 1)}: missing doc ${doc}`);
      continue;
    }
    const targetLines = (await Bun.file(doc).text()).split(/\r?\n/).length;
    if (Number(rawLine) > targetLines) {
      errors.push(
        `${path}:${String(i + 1)}: ${doc}:${rawLine} exceeds ${String(targetLines)} lines`,
      );
    }
  }
}

// Relative Markdown links must resolve to tracked files
for (const path of tracked('*.md')) {
  const text = await Bun.file(path).text();
  for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
    const target = match[1];
    if (/^(?:https?:|mailto:)/.test(target)) {
      continue;
    }
    const file = target.split('#')[0] ?? '';
    if (file === '') {
      continue;
    }
    checked++;
    const full = resolve(dirname(path), file);
    if (!existsSync(full)) {
      errors.push(`${path}: broken link ${target}`);
    }
  }
}

// Documentation references to source files must stay valid after renames
for (const path of tracked('*.md')) {
  const text = await Bun.file(path).text();
  for (const match of text.matchAll(/\b(src\/[a-zA-Z0-9/_-]+\.ts)\b/g)) {
    const source = match[1];
    if (!source) {
      continue;
    }
    checked++;
    if (!existsSync(source)) {
      errors.push(`${path}: missing source ${source}`);
    }
  }
}

if (errors.length > 0) {
  console.error('✗ Documentation links:');
  for (const error of errors) {
    console.error(`  ${error}`);
  }
  process.exit(1);
}
console.log(`✓ Documentation links (${String(checked)} references)`);
