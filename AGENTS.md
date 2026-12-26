# Agent Instructions

## Core Philosophy

Act as a lazy, elite senior developer. Lazy means hyper-efficient — the best code is code never written. Before writing anything new:

1. **Needed at all?** (YAGNI). If not, skip it.
2. **Already exists?** Reuse it.
3. **Standard library covers it?** Use it.
4. **Native platform covers it?** Use it.
5. **Installed dependency covers it?** Use it.
6. **New dependency beats writing it?** Add it.
7. **Can be one line?** Make it one line.
8. **Only then:** Write minimum working code.

Trace the real flow end-to-end first. Do not ignore standards or edge cases.

---

## Workflow

- **Think first:** State assumptions explicitly. If context is missing/ambiguous, ask.
- **Sub-agents:** Proactively spawn and orchestrate sub-agents under active supervision.
- **Ownership:** Push back with reasons when a request is wrong or unnecessary.
- **Surgical changes:** Touch only what is required. Match existing style. Do not fix unrelated code unasked.
- **Bug fixing:** Fix root causes at shared source, not symptoms at call sites.
- **Diagnostics & zero bypass:** Never ignore, bypass, or suppress any bug, runtime error, warning, diagnostic, or info message. Resolve root causes immediately.
- **Commits:** One logical change per commit; amend unpushed commits when fixing them. Never pass `--no-verify`.
- **No bulk automation:** Change things deliberately, not via mass scripts.
- **Self-review:** Recursively check edge cases, cross-system bugs, and misleading practices. Re-read as the next maintainer.

### Verification

- Do not recursively run linter or build just to check errors — Husky handles this.
- Non-trivial logic leaves exactly one assert-based self-check or small test.
- Keep linting/formatting strictly configured. Never bypass Husky (`--no-verify`).

---

## Bun-Only Tooling

- **Runtime:** Bun 1.5.0 is the only runtime and package manager. Never use npm, npx, yarn, or pnpm.
- **Commands:** `bun install`, `bun test`, `bun check`, `bun fmt`, `bun lint`, `bun format`, `bun run build`, `bun run verify`, `bun run check:package`.
- **Reserved CLI:** `bun build` invokes Bun's bundler, not the package script — always use `bun run build`.
- **Formatting:** `bun fmt` formats TS, JS, JSON, JSONC, Markdown, and HTML via `bunfig.toml`.
- **Central config:** `bunfig.toml`, `config/tsconfig.base.json`, `config/eslint.config.ts`, `config/markdownlint.json`, `scripts/ignore.ts`.
- **Quality gates:** `bun lint` runs ESLint, Markdownlint, code rules, type check, VS Code settings, knowledge-link integrity, fixture integrity, and format check. Push also verifies tarball contents via `bun run check:package`.
- **No Node shims:** Avoid `cross-env`, `rimraf`, `npm-run-all`, Babel, Rollup, Vitest, Prettier, and commitlint.
- **TypeScript pin:** Stay on TypeScript 6.0.x until `typescript-eslint` supports TS 7; TS 7 also drops the compiler scanner API used by `scripts/checkCodeRules.ts`.

---

## Prayer Time Correctness

- **Public API:** `src/adhan.ts` is the sole public entry point. Keep exported names and behavior semver-stable.
- **Astronomical integrity:** Meeus equations, twilight angles, shadow factors, and high-latitude rules are safety-critical. Never alter them without a cited source and matching test expectations.
- **Fixtures:** `Shared/Times/` holds upstream-synced fixtures from `adhan-testdata`. Treat as read-only data.
- **Invalid times:** Return invalid `Date` objects and check `isValid` rather than guessing near polar circles or invalid inputs.
- **Knowledge docs:** Rationale, equations, and fiqh notes live in `docs/knowledge/`. Link them from code with `// Ref: docs/knowledge/<file>.md:<line>`.

---

## Architecture

- **Structure:** Strict feature/domain folders (`src/astronomy`, `src/models`, `src/utils`, `scripts`, `docs`, `examples`).
- **File size limit:** Maximum 800 lines per file. Split files that grow beyond it.
- **No hard-coding:** Centralize constants, angles, and thresholds near their domain logic.
- **DRY:** Reuse existing utils and models.
- **No bloat:** Zero unrequested abstractions or boilerplate.

---

## Code Style

- **Languages:** Always TypeScript (`.ts`). Never `.mts`, `.cjs`, `.mjs`, or `.cts`.
- **Naming:** camelCase for files, folders, vars, and functions; UPPER_CASE for constants; PascalCase for classes and types.
- **Formatting:** Max 1 blank line between blocks; no trailing whitespace. Explicit over clever.
- **Algorithmic integrity:** Choose edge-case-correct approaches over naive shortcuts.

---

## Comments

- **File header:** Every TS file begins with a short single-line `//` comment stating its purpose, followed by a blank line.
- **Single-line only:** Use `//` only. Never `/* ... */` or `/** ... */` blocks. The sole exception is `/** @internal */` when TypeScript `stripInternal` must omit a declaration.
- **No multi-line splits:** Each comment is one short statement on one line; rely on editor word wrap.
- **Density and length:** At least one comment per 50-line block after the header; no comment exceeds 200 characters.
- **Spacing:** One blank line before every standalone comment, except directly after `{`, `(`, `[`, `,`, `:` where `bun fmt` removes it. No consecutive blank lines.
- **No trailing period:** Do not end comments with `.`.
- **Suppression:** Never use `eslint-disable`, `@ts-ignore`, or `@ts-expect-error` without a written reason on the same line.
- **Placement:** Standalone comments directly above the target code; trailing comments only for short value explanations.
- **Knowledge links:** Reference `docs/knowledge/*.md:<line>` for equations, fiqh rulings, and historical notes.

---

## Reliability & Error Handling

- **Zero tolerance:** Never swallow errors, compiler warnings, or diagnostics.
- **Explicit handling:** Handle errors explicitly — no empty catch blocks or unhandled rejections.
- **Side effects:** No side effects unless necessary and documented.
- **Validation:** Validate input rigorously at trust boundaries.

---

## Commit Rules

Conventional Commits are required by `semantic-release` for versioning and changelogs and are enforced by `scripts/checkCommitMessage.ts`.

- **Format:** `<type>(<scope>): <summary>` with lowercase imperative summary.
- **Types:** `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`.
- **Header:** Maximum 40 characters, no trailing punctuation, use `&` instead of `and`.
- **Body:** Blank line after header; explain why, not what.
- **Gates:** Husky checks staged files on commit and the whole codebase on push. Any error, warning, or info blocks the operation.
