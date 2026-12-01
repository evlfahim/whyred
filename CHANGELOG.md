# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-01

First public-ish release: local-first CI failure explainer.

### Added

- `@whyred/core`: dependency-free library with `parseLog`, `classify`, `explain`, and `buildSummaryArtifact`
- Failure classification: compile, unit-test, dependency, infra, timeout, unknown — with confidence scores
- One-line why-red verdict with failing file/test/step and a next repro command per failure class (npm, pytest, go, pip/venv)
- Fixture corpus under `packages/core/fixtures` with snapshot tests
- `@whyred/cli`: `whyred explain <logfile|-> --json` / `--format text` and `whyred summary` for GitHub Actions/PR artifacts
- `@whyred/web`: local Vite + React UI (paste/upload log, verdict, confidence, failing location, repro command with copy button, raw excerpt)
- JSON output for automation; end-to-end CLI checks
- GitHub Actions/PR summary artifact writer (markdown + JSON)

### Known limitations

- No screenshots yet in `docs/screenshots/`
- VS Code plugin not yet shipped (core is ready for it)
