import type { FailureClass, LogInput, ReproCommand, Verdict } from './types.js';
import { parseLog, type ParsedLog } from './parser.js';
import { classify } from './classify.js';

function firstError(parsed: ParsedLog): string | undefined {
  return parsed.errorLines[0]?.trim();
}

function detectEcosystem(input: LogInput, parsed: ParsedLog): 'python' | 'go' | 'rust' | 'node' | 'unknown' {
  const hay = `${input.content}\n${parsed.file ?? ''}`;
  if (/pytest|\.py\b|python|pip|requirements/i.test(hay)) return 'python';
  if (/\bgo test\b|\.go\b|\bgo\b/i.test(hay) && /\.go|go test|go build/i.test(hay)) return 'go';
  if (/cargo|\.rs\b|rustc/i.test(hay)) return 'rust';
  if (/npm|yarn|pnpm|node|tsc|jest|vitest|webpack|vite|eslint|typescript/i.test(hay)) return 'node';
  return 'unknown';
}

function buildRepro(cls: FailureClass, parsed: ParsedLog, input: LogInput): ReproCommand | undefined {
  const eco = detectEcosystem(input, parsed);
  const file = parsed.file;
  const test = parsed.testName;

  if (cls === 'dependency') {
    if (eco === 'python') return { command: 'pip install -r requirements.txt', rationale: 'Dependency resolution failed; reinstall dependencies' };
    if (eco === 'go') return { command: 'go mod tidy && go build ./...', rationale: 'Dependency resolution failed; re-resolve modules' };
    if (eco === 'rust') return { command: 'cargo fetch', rationale: 'Dependency resolution failed; re-fetch crates' };
    return { command: 'npm ci', rationale: 'Dependency resolution failed; reinstall from lockfile' };
  }

  if (cls === 'compile') {
    if (eco === 'python') return { command: 'python -m py_compile ' + (file ?? '.'), rationale: 'Syntax/compile error; compile the failing file' };
    if (eco === 'go') return { command: 'go build ./...', rationale: 'Compile error; rebuild all packages' };
    if (eco === 'rust') return { command: 'cargo check', rationale: 'Compile error; type-check the crate' };
    if (/tsc|typescript|\.ts\b/i.test(input.content)) return { command: 'npx tsc --noEmit', rationale: 'TypeScript compile error; type-check without emitting' };
    return { command: 'npm run build', rationale: 'Compile error; rebuild' };
  }

  if (cls === 'unit-test') {
    if (eco === 'python') {
      const cmd = file && test ? `pytest ${file}::${test}` : test ? `pytest -k "${test}"` : 'pytest';
      return { command: cmd, rationale: 'Unit test failed; re-run the failing test' };
    }
    if (eco === 'go') return { command: 'go test ./...', rationale: 'Unit test failed; re-run all Go tests' };
    if (eco === 'rust') return { command: 'cargo test', rationale: 'Unit test failed; re-run Rust tests' };
    if (file) return { command: `npm test -- ${file}`, rationale: 'Unit test failed; re-run the failing test file' };
    return { command: 'npm test', rationale: 'Unit test failed; re-run the test suite' };
  }

  if (cls === 'timeout') {
    if (eco === 'python') return { command: 'pytest', rationale: 'Test timed out; re-run the suite' };
    if (eco === 'go') return { command: 'go test ./...', rationale: 'Test timed out; re-run the suite' };
    return { command: 'npm test', rationale: 'Build timed out; re-run the suite' };
  }

  if (cls === 'infra') {
    return { command: 'npm test', rationale: 'Infrastructure error; re-run the build/test step' };
  }

  // unknown
  if (eco === 'python') return { command: 'pytest', rationale: 'Unknown failure; re-run the test suite' };
  if (eco === 'go') return { command: 'go test ./...', rationale: 'Unknown failure; re-run the test suite' };
  return { command: 'npm test', rationale: 'Unknown failure; re-run the test suite' };
}

function buildSummary(cls: FailureClass, parsed: ParsedLog, confidence: number, eco: string): string {
  const err = firstError(parsed);
  const short = err ? err.slice(0, 160) : undefined;
  switch (cls) {
    case 'compile':
      return `Compile failed${parsed.file ? ` in ${parsed.file}` : ''}${short ? `: ${short}` : ''}`;
    case 'unit-test': {
      if (eco === 'python' && parsed.testName) {
        const loc = parsed.file ? `${parsed.file}::${parsed.testName}` : parsed.testName;
        return `Test failed: ${loc}`;
      }
      return `Test failed${parsed.testName ? `: ${parsed.testName}` : ''}${short ? ` — ${short}` : ''}`;
    }
    case 'dependency':
      return `Dependency resolution failed${short ? `: ${short}` : ''}`;
    case 'infra':
      return `Infrastructure error${parsed.step ? ` in "${parsed.step}"` : ''}${short ? `: ${short}` : ''}`;
    case 'timeout':
      return `Build timed out${parsed.step ? ` in "${parsed.step}"` : ''}${short ? `: ${short}` : ''}`;
    default:
      return `Build failed${short ? `: ${short}` : ' (unknown cause)'}`;
  }
}

/**
 * Build a one-line why-red verdict plus the next repro command.
 */
export function explain(input: LogInput): Verdict {
  const parsed = parseLog(input);
  const { class: cls, confidence } = classify(input);
  const eco = detectEcosystem(input, parsed);
  return {
    class: cls,
    confidence,
    summary: buildSummary(cls, parsed, confidence, eco),
    failingFile: parsed.file,
    failingTest: parsed.testName,
    failingStep: parsed.step,
    repro: buildRepro(cls, parsed, input),
  };
}
