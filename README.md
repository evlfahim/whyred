# WhyRed

Local-first CI failure explainer. Paste a raw CI log and get a one-line **why-red** verdict, the failing step/file/test, and the exact next repro command — so a red build ends in the next action instead of a wall of logs.

No account, no paid service, works offline.

## Install

Requires Node.js >= 18.

```sh
npm install
npm run build
```

## Usage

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

## Test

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

## VS Code plugin

Because all logic is in `@whyred/core` (a dependency-free library), a VS Code extension can import it directly:

```ts
import { explain } from '@whyred/core';
```

Plan: an extension that reads the active terminal/CI log (or a file), runs `explain`, and shows the verdict in the Problems panel / status bar, with the repro command as a quick-fix or status-bar tooltip. The same fixture corpus in `packages/core/fixtures` can be reused as extension tests.

## License

MIT
