# WhyRed

> A local-first CI failure explainer that turns raw logs into a one-line why-red verdict plus the exact next repro command, so a red build ends in the next action instead of a wall of logs.

Task: WhyRed: local-first CI failure explainer that turns logs into one-line why-red verdicts with the next repro command, better than CI dashboards by ending in the next action, later a VS Code plugin #devtools #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- CI dashboards show pass/fail but not the cause or the next command
- travis-logs streams and archives logs but does not diagnose or recommend a repro
- ci-reporter surfaces logs in PR comments but leaves triage to the human
- Generic log viewers require manual scrolling and pattern-matching

## Features
- Parse CI logs from files, stdin, or GitHub Actions/PR artifacts
- Classify failures: compile, unit test, dependency/security, infra/config, timeout, unknown
- Emit a one-line verdict with confidence and the failing file/test/step
- Generate the next repro command (e.g. npm test -- path, pytest -k, go test ./...)
- Local-first: no account, no paid service, works offline
- JSON output for automation plus a small local web UI
- Fixture-driven regression tests for common CI failure shapes
- Core logic isolated from UI so it can be wrapped as a VS Code plugin later

## Stack
TypeScript/Node workspace: packages/core (pure parser/classifier/verdict), packages/cli (commander), packages/web (Vite + React local UI), vitest for tests

## Becoming a plugin
Keep all logic in packages/core as a dependency-free library; CLI and web are thin adapters. Later, a VS Code extension imports @whyred/core and shows the verdict in the Problems panel/status bar, with the same fixtures as tests.

## Steps
- [x] 1. Init npm workspace with packages/core, packages/cli, packages/web; add vitest and tsconfig; run npm test to confirm green
- [x] 2. Define core types (LogInput, FailureClass, Verdict, ReproCommand) and a failing test for classification
- [x] 3. Implement log parser that extracts failing step, file, test name, and error lines from fixture logs
- [x] 4. Implement classifier rules for compile/test/dependency/infra/timeout/unknown with confidence scores
- [x] 5. Implement verdict generator: one-line why-red plus next repro command per failure class
- [x] 6. Add fixture corpus under packages/core/fixtures and snapshot tests for each failure class
- [x] 7. Build CLI: whyred explain <logfile|-> --json and --format text; verify it prints verdict + repro on fixtures
- [x] 8. Add GitHub Actions/PR log adapter that reads CI output and writes a summary artifact
- [x] 9. Build local web UI: paste/upload log, show verdict, confidence, failing location, repro command, and raw excerpt
- [x] 10. Add end-to-end check: run CLI on fixture, assert JSON schema and repro command
- [x] 11. Package core/cli with npm workspaces and bin entries; verify npx-style local run
- [x] 12. Write README with install/run/test commands, architecture, and how to turn it into a VS Code plugin
- [x] 13. Fix detectEcosystem to recognize pip/python logs (e.g. 'pip', 'requirements', '.py', 'pytest') so python-dependency.log yields a pip/venv repro instead of npm ci
- [x] 14. Improve parser/classifier for python test logs to extract the failing test name and emit a targeted repro (pytest -k or pytest path::test) and a cleaner summary
- [ ] 15. Make step extraction pick the failing ##[group]/step rather than the first group in github-actions.log
- [ ] 16. Fix summary markdown escaping so punctuation in commands/paths is not over-escaped
