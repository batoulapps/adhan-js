// Centralize ignore resolution from git so every tool shares one source

import { execFileSync } from 'node:child_process';

const ROOT = import.meta.dir;

// Upstream fixtures are synced verbatim and must stay unformatted
export const EXTRA_IGNORES = ['Shared/**'];

// Git owns the ignore list, including nested and global excludes
export function gitIgnored(): string[] {
  try {
    return execFileSync(
      'git',
      [
        'ls-files',
        '--others',
        '--ignored',
        '--exclude-standard',
        '--directory',
      ],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    )
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    // Outside a worktree every file remains lintable
    return [];
  }
}

// Collapse ignored directories into recursive globs for ESLint
export function eslintGlobs(): string[] {
  const dirs = new Set<string>();
  const files = new Set<string>();
  for (const path of [...gitIgnored(), ...EXTRA_IGNORES]) {
    if (path.endsWith('/')) {
      dirs.add(path.slice(0, -1));
    } else {
      files.add(path);
    }
  }
  const globs = [...dirs].map((dir) => `${dir}/**`);
  for (const file of files) {
    if ([...dirs].some((dir) => file.startsWith(`${dir}/`))) {
      continue;
    }
    globs.push(file);
  }
  return globs;
}

// List tracked files matching an extension for scoped quality checks
export function trackedFiles(extension: string, directory = ''): string[] {
  const pattern = `${directory ? `${directory}/` : ''}**/*.${extension}`;
  return execFileSync('git', ['ls-files', pattern], {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}
