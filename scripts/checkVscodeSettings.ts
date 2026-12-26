// Validate VS Code workspace settings against current non-deprecated keys

const SETTINGS = '.vscode/settings.json';

// Known valid keys for this workspace; unknown keys may be deprecated or misspelled
const ALLOWED = new Set([
  'files.associations',
  'files.eol',
  'files.insertFinalNewline',
  'files.trimTrailingWhitespace',
  'files.trimFinalNewlines',
  'files.exclude',
  'search.exclude',
  'files.watcherExclude',
  'editor.tabSize',
  'editor.insertSpaces',
  'editor.detectIndentation',
  'editor.rulers',
  'editor.formatOnSave',
  'editor.codeActionsOnSave',
  'js/ts.tsdk.path',
  'js/ts.tsdk.promptToUseWorkspaceVersion',
  'js/ts.preferences.importModuleSpecifier',
  'js/ts.preferences.quoteStyle',
  'js/ts.updateImportsOnFileMove.enabled',
  'js/ts.tsserver.experimental.enableProjectDiagnostics',
  'eslint.useFlatConfig',
  'eslint.options',
  'eslint.validate',
  'markdownlint.configFile',
  'markdownlint.validate',
  '[markdown]',
]);

// Deprecated TypeScript aliases reported by modern VS Code versions
const DEPRECATED: Record<string, string> = {
  'typescript.tsdk': 'js/ts.tsdk.path',
  'typescript.enablePromptUseWorkspaceTsdk':
    'js/ts.tsdk.promptToUseWorkspaceVersion',
  'typescript.preferences.importModuleSpecifier':
    'js/ts.preferences.importModuleSpecifier',
  'typescript.preferences.quoteStyle': 'js/ts.preferences.quoteStyle',
  'typescript.updateImportsOnFileMove.enabled':
    'js/ts.updateImportsOnFileMove.enabled',
  'typescript.tsserver.experimental.enableProjectDiagnostics':
    'js/ts.tsserver.experimental.enableProjectDiagnostics',
};

const raw = await Bun.file(SETTINGS).text();
const stripped = raw.replace(/^\s*\/\/.*$/gm, '');
let parsed: Record<string, unknown>;
try {
  parsed = JSON.parse(stripped) as Record<string, unknown>;
} catch (error) {
  throw new Error(`${SETTINGS} is not valid JSONC`, { cause: error });
}

// Reject unknown keys so typos and deprecated aliases cannot be committed
const errors: string[] = [];
for (const [key, value] of Object.entries(parsed)) {
  const replacement = DEPRECATED[key];
  if (replacement) {
    errors.push(`${key} is deprecated; use ${replacement}`);
    continue;
  }
  if (!ALLOWED.has(key)) {
    errors.push(`Unknown or deprecated setting: ${key}`);
  }
  if (key === '[markdown]' && typeof value === 'object' && value !== null) {
    for (const nested of Object.keys(value)) {
      if (!nested.startsWith('editor.')) {
        errors.push(`Unexpected [markdown] setting: ${nested}`);
      }
    }
  }
}
if (errors.length > 0) {
  console.error(`✗ ${SETTINGS}`);
  for (const error of errors) {
    console.error(`  ${error}`);
  }
  process.exit(1);
}
console.log(`✓ ${SETTINGS} (${String(Object.keys(parsed).length)} settings)`);
