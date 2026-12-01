# WhyRed

**Local-first CI failure explainer — paste a raw CI log and get a one-line why-red verdict, the failing step/file/test, and the exact next repro command.** A red build ends in the next action, not a wall of logs.

No account, no paid service, works offline.

> Screenshots: none yet — `docs/screenshots/` is empty. Add a CLI or web-UI capture there and reference it here.

## Why it's better than the alternatives

| Tool | Shows pass/fail | Diagnoses cause | Recommends repro | Local-first |
| --- | --- | --- | --- | --- |
| CI dashboards | ✅ | ❌ | ❌ | ✅ |
| travis-logs | ✅ | ❌ | ❌ | ✅ |
| ci-reporter | ✅ | partial (PR comments) | ❌ | ✅ |
| Generic log viewers | ❌ | ❌ | ❌ | ✅ |
| **WhyRed** | ✅ | ✅ (classified + confidence) | ✅ (exact command) | ✅ |

## Features

- Parse CI logs from files, stdin, or GitHub Actions/PR artifacts
- Classify failures: compile, unit test, dependency/security, infra/config, timeout, unknown — with confidence scores
- One-line verdict with the failing file/test/step
- Next repro command per failure class (`npm test -- path`, `pytest -k`, `pytest path::test`, `go test ./...`, …)
- Local-first: no account, no paid service, works offline
- JSON output for automation plus a small local web UI
- Fixture-driven regression tests for common CI failure shapes
- Core logic isolated from UI so it can become a VS Code plugin

## Install

Requires Node.js >= 18.

```sh
npm install
npm run build
```

## Run

### CLI

```sh
# Explain a log file (text output)
npx whyred explain packages/core/fixtures/unit-test.log

# JSON output (for automation)
npx whyred explain packages/core/fixtures/compile.log --json

# Read from stdin
cat ci.log | npx whyred explain -

# GitHub Actions / PR summary artifact
npx whyred summary packages/core/fixtures/github-actions.log --out summary.md --json-out summary.json
```

Exit codes: `0` on success, `1` on error (e.g. missing log file).

### Web UI

```sh
npm run dev --workspace @whyred/web      # dev server (Vite)
npm run build --workspace @whyred/web    # production build into packages/web/dist
npm run preview --workspace @whyred/web  # serve the production build
```

The UI lets you paste or upload a log, shows the verdict, confidence, failing location, repro command (with copy button) and the raw excerpt.

### Library (`@whyred/core`)

```ts
import { explain, parseLog, classify, buildSummaryArtifact } from '@whyred/core';

const verdict = explain({ content: logText, source: 'ci.log' });
// { class, confidence, summary, failingFile?, failingTest?, failingStep?, repro?: { command, rationale? } }
```

## Tests

```sh
npm test          # vitest: unit, snapshot, CLI and e2e tests
npm run typecheck # tsc --noEmit across all packages
npm run build     # build core, cli and web
```

## Architecture

npm workspaces monorepo:

- `packages/core` — dependency-free library: `parseLog` (extract failing step/file/test/error lines), `classify` (compile / unit-test / dependency / infra / timeout / unknown with confidence), `explain` (one-line verdict + repro command), `buildSummaryArtifact` (GitHub Actions/PR markdown + JSON). Fixtures live in `packages/core/fixtures`.
- `packages/cli` — thin `commander` adapter exposing `whyred explain` and `whyred summary`.
- `packages/web` — thin Vite + React adapter; imports `@whyred/core` directly.

All logic lives in `@whyred/core`; CLI and web are adapters, so the core can be reused anywhere.

## Becoming a VS Code plugin

Because all logic is in `@whyred/core` (a dependency-free library), a VS Code extension can import it directly:

```ts
import { explain } from '@whyred/core';
```

Plan: an extension that reads the active terminal/CI log (or a file), runs `explain`, and shows the verdict in the Problems panel / status bar, with the repro command as a quick-fix or status-bar tooltip. The same fixture corpus in `packages/core/fixtures` can be reused as extension tests.

## License

MIT
