// Validate Conventional Commit messages for semantic-release and quality

const TYPES = new Set([
  'build',
  'chore',
  'ci',
  'docs',
  'feat',
  'fix',
  'perf',
  'refactor',
  'revert',
  'style',
  'test',
]);
const HEADER = /^([a-z]+)(?:\(([a-z0-9-]+)\))?(!)?: (.+)$/;

function validate(message: string): string[] {
  const errors: string[] = [];
  const lines = message.split(/\r?\n/);
  const header = lines[0] ?? '';
  const match = HEADER.exec(header);

  if (!match) {
    return [
      'Use Conventional Commit format: <type>(<scope>): <summary>',
      `Allowed types: ${[...TYPES].join(', ')}`,
    ];
  }

  const [, type, , , subject] = match;
  if (!TYPES.has(type)) {
    errors.push(`Unknown commit type "${type}"`);
  }

  // Keep the header short so changelogs and git logs stay scannable
  if (header.length > 40) {
    errors.push(`Header exceeds 40 characters (${String(header.length)})`);
  }
  if (/[.!?]$/.test(subject)) {
    errors.push('Subject must not end with punctuation');
  }
  if (/^[A-Z]/.test(subject)) {
    errors.push('Subject must start lowercase');
  }
  if (/\band\b/i.test(subject)) {
    errors.push('Use "&" instead of "and" in the subject');
  }
  if (lines.length > 1 && lines[1].trim() !== '') {
    errors.push('Leave a blank line after the header');
  }
  return errors;
}

// Require a commit message file path from the caller
const file = process.argv[2];
if (!file) {
  throw new Error('Pass the commit message file path');
}
const message = await Bun.file(file).text();
const errors = validate(message);
if (errors.length > 0) {
  console.error('Invalid commit message:');
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}
