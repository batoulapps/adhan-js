// Enforce mechanical code and comment rules across TypeScript sources

import ts from 'typescript';

const MAX_LINES = 800;
const MAX_COMMENT_LENGTH = 200;
const BLOCK_SIZE = 50;
const CONFIG_NAMES = new Set(['eslint.config.ts']);

interface RuleError {
  line: number;
  message: string;
}

// Allow exempt config files and strip test suffixes before checking names
function isCamelCase(name: string): boolean {
  if (CONFIG_NAMES.has(name)) {
    return true;
  }
  const stem = name.replace(/(\.d)?\.ts$/, '').replace(/\.test$/, '');
  return /^[a-z][a-zA-Z0-9]*$/.test(stem);
}

function getFiles(args: string[]): string[] {
  if (args.includes('--staged')) {
    const diff = Bun.spawnSync(
      [
        'git',
        'diff',
        '--cached',
        '--name-only',
        '--diff-filter=ACMR',
        '--',
        '*.ts',
      ],
      { stdout: 'pipe' },
    );
    return new TextDecoder()
      .decode(diff.stdout)
      .split(/\r?\n/)
      .filter((line) => line.endsWith('.ts'));
  }
  if (args.length > 0) {
    return args.filter((arg) => !arg.startsWith('--'));
  }
  const tracked = Bun.spawnSync(['git', 'ls-files', '*.ts'], {
    stdout: 'pipe',
  });
  return new TextDecoder()
    .decode(tracked.stdout)
    .split(/\r?\n/)
    .filter((line) => line.endsWith('.ts'));
}

function scanComments(text: string) {
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    false,
    ts.LanguageVariant.Standard,
    text,
  );
  const comments: { kind: ts.SyntaxKind; line: number; text: string }[] = [];
  let templateDepth = 0;
  let token = scanner.scan();
  while (token !== ts.SyntaxKind.EndOfFileToken) {
    if (token === ts.SyntaxKind.TemplateHead) {
      // Resume template lexing after ${...} so /** inside strings is not a comment
      templateDepth++;
    } else if (token === ts.SyntaxKind.CloseBraceToken && templateDepth > 0) {
      token = scanner.reScanTemplateToken(false);
      if (token === ts.SyntaxKind.TemplateTail) {
        templateDepth--;
      }
      continue;
    }
    if (
      token === ts.SyntaxKind.SingleLineCommentTrivia ||
      token === ts.SyntaxKind.MultiLineCommentTrivia
    ) {
      const start = scanner.getTokenStart();
      const line = text.slice(0, start).split('\n').length - 1;
      comments.push({
        kind: token,
        line,
        text: scanner.getTokenText(),
      });
    }
    token = scanner.scan();
  }
  return comments;
}

function checkFile(path: string, text: string): RuleError[] {
  const errors: RuleError[] = [];
  const lines = text.split(/\r?\n/);
  const isScript = /^scripts[\\/]/.test(path);

  // Enforce the 800-line cap and file header across every TypeScript file
  if (lines.length > MAX_LINES) {
    errors.push({
      line: 1,
      message: `File exceeds ${String(MAX_LINES)} lines (${String(lines.length)})`,
    });
  }
  const name = path.split(/[\\/]/).pop() ?? path;
  if (!isCamelCase(name)) {
    errors.push({ line: 1, message: `Filename is not camelCase: ${name}` });
  }
  if (!lines[0]?.startsWith('// ') || lines[1] !== '') {
    errors.push({
      line: 1,
      message: 'Start with a single-line // header followed by a blank line',
    });
  }

  const comments = scanComments(text);
  const commentLines = new Set<number>();

  for (const comment of comments) {
    commentLines.add(comment.line);
    if (comment.kind === ts.SyntaxKind.MultiLineCommentTrivia) {
      // TypeScript stripInternal requires the single-line /** @internal */ JSDoc tag
      if (comment.text === '/** @internal */') {
        commentLines.add(comment.line);
        continue;
      }
      errors.push({
        line: comment.line + 1,
        message: 'Use single-line // comments only',
      });
      continue;
    }
    const value = comment.text.replace(/^\/\/\s?/, '').trimEnd();
    if (value.length > MAX_COMMENT_LENGTH) {
      errors.push({
        line: comment.line + 1,
        message: `Comment exceeds ${String(MAX_COMMENT_LENGTH)} characters`,
      });
    }
    if (value.endsWith('.')) {
      errors.push({
        line: comment.line + 1,
        message: 'Do not end a comment with a period',
      });
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? '';
    if (/[ \t]+$/.test(line)) {
      errors.push({ line: i + 1, message: 'Remove trailing whitespace' });
    }
    if (line.trim() === '' && (lines[i - 1] ?? '').trim() === '') {
      errors.push({ line: i + 1, message: 'Use at most one blank line' });
    }
    if (
      /\bdebugger\b/.test(line) ||
      (!isScript && line.includes('console.log('))
    ) {
      errors.push({ line: i + 1, message: 'Remove debug statements' });
    }
    if (/catch\s*\{\s*\}/.test(line)) {
      errors.push({ line: i + 1, message: 'Handle errors explicitly' });
    }

    // This file defines the directive pattern itself, so it is exempt from the check
    if (
      !path.endsWith('checkCodeRules.ts') &&
      /(eslint-disable|@ts-ignore|@ts-expect-error)/.test(line)
    ) {
      if (!line.includes('--') && !/:\s*\S/.test(line)) {
        errors.push({
          line: i + 1,
          message: 'Suppression requires a written reason on the same line',
        });
      }
    }
    if (!/^\s*\/\//.test(line) || i === 0) {
      continue;
    }
    if (commentLines.has(i - 1)) {
      errors.push({
        line: i + 1,
        message: 'Do not split a comment across consecutive lines',
      });
    }
    if (i === 1 || (lines[i - 1] ?? '').trim() === '') {
      continue;
    }
    if (!/[{([,:]$/.test((lines[i - 1] ?? '').trimEnd())) {
      errors.push({
        line: i + 1,
        message: 'Leave a blank line before a standalone comment',
      });
    }
  }

  // Require at least one comment per 50-line block after the file header
  for (let start = 1; start < lines.length; start += BLOCK_SIZE) {
    const end = Math.min(start + BLOCK_SIZE, lines.length);
    if (end - start < 10) {
      continue;
    }
    let found = false;
    for (let i = start; i < end; i++) {
      if (commentLines.has(i)) {
        found = true;
        break;
      }
    }
    if (!found) {
      errors.push({
        line: start + 1,
        message: `Add a comment in the ${String(BLOCK_SIZE)}-line block starting here`,
      });
    }
  }

  return errors;
}

const files = getFiles(process.argv.slice(2));
let failures = 0;
for (const path of files) {
  const errors = checkFile(path, await Bun.file(path).text());
  if (errors.length === 0) {
    continue;
  }
  failures += errors.length;
  console.error(`✗ ${path}`);
  for (const error of errors) {
    console.error(`  ${path}:${String(error.line)}: ${error.message}`);
  }
}

// Report a failure status when any rule is violated
if (failures > 0) {
  console.error(`Code rules failed with ${String(failures)} issue(s)`);
  process.exit(1);
}
console.log(`✓ Code rules passed (${files.length} files)`);
