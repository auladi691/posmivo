# Forms quality checks — 12 December 2026

Local working tree, Node 24.18.0, pnpm 11.9.0. Package scripts ran directly without Turbo cache replay. No sudo or browser; no application source edits.

| Gate                     | Result | Evidence                                                                                                                                                                                                                                                   |
| ------------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace typecheck      | PASS   | `pnpm -r --no-bail run typecheck`: all six packages passed.                                                                                                                                                                                                |
| Workspace lint           | PASS   | `pnpm -r --no-bail run lint`: all six passed. These scripts run TypeScript, not a formatter.                                                                                                                                                               |
| Design system            | PASS   | `pnpm audit:design-system`: 28 contrast pairs, zero undefined variables, zero broken links across 240 Markdown files, 75/77 `!important` budget.                                                                                                           |
| Full web suite           | PASS   | `pnpm --filter @pos/web exec vitest run --maxWorkers=2`: 272/272 passed, 53/53 files.                                                                                                                                                                      |
| Production webpack build | PASS   | `NEXT_DIST_DIR=.next-final next build --webpack` passed in a temporary workspace with local dependency copies: 8/8 pages generated, standalone packaging complete. Initial attempt with externally linked dependencies failed during packaging (`EACCES`). |

Initial web run: 271/272 passed. Running `app/feedback.test.tsx` alone reproduced the missing `Tutup` button. Not timing: the shared form now intentionally renders refresh failures inline (see `docs/forms-kasir-auth.md`). The updated case checks the exact inline alert, absence of a dialog, and clicks `Muat ulang tampilan`. Retry must still save once, refresh twice and show success.

| Other gate                                 | Result          | Evidence                                                                                                                                               |
| ------------------------------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Other workspace tests                      | PASS with skips | Contracts: 61 passed. Mobile: 103 passed. API: 55 passed, 92 skipped. Database: no test files. Workspace test command exited 1 because of web failure. |
| Web whitespace                             | PASS            | `git diff --check -- apps/web` reported no errors.                                                                                                     |
| Workspace whitespace                       | FAIL            | `git diff --check` reported an extra blank line at EOF in `quality/local-pilot-checkpoint.md:158`.                                                     |
| Scoped formatting                          | FAIL            | `prettier --check` flagged all 18 modified tracked web files checked (generated `next-env.d.ts` excluded). No formatting applied.                      |
| Visual regression and browser interactions | NOT TESTED      | Excluded by request.                                                                                                                                   |
