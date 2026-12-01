import type { FailureClass, LogInput } from './types.js';
import { parseLog } from './parser.js';

interface Rule {
  class: FailureClass;
  pattern: RegExp;
  confidence: number;
}

// Ordered: first match wins. Timeout before others because exit 124 / timeout text is unambiguous.
const RULES: Rule[] = [
  { class: 'timeout', pattern: /timeout|timed out|exit code 124|exceeded.*(?:time|limit)|Async callback was not invoked/i, confidence: 0.95 },
  { class: 'infra', pattern: /ECONNREFUSED|ECONNRESET|ETIMEDOUT|network|socket|exit code|Process completed|##\[error\]|fatal:|permission denied|no space|disk|OOM|killed|ENOMEM|ENOEXEC|ENOTEMPTY|unknown host|connection refused|connection reset|npm ERR! network/i, confidence: 0.8 },
  { class: 'dependency', pattern: /ERESOLVE|EUSAGE|E404|ENOTFOUND|404 Not Found|peer dep|missing:|Cannot find module|module not found|Could not resolve|Failed to fetch|registry|yarn (?:error|warning)|npm ERR! code E|npm ERR! ERESOLVE|Could not find a version|No matching distribution|pip install|requirements|Could not resolve|Failed to fetch|Could not find a version that satisfies/i, confidence: 0.9 },
  { class: 'compile', pattern: /error TS\d{4}|\bTS\d{4}\b|cannot find name|undefined symbol|compilation failed|Build failed|\[build failed\]|SyntaxError|Type error|error\[E\d+\]|fatal error|(?:^|[^\w])error: expected|undefined:|cannot use|tsc|webpack|vite build|eslint|esbuild|rustc|cargo check|cargo build/i, confidence: 0.85 },
  { class: 'unit-test', pattern: /✕|✓|FAIL\s|PASS\s|AssertionError|assert|expected .* to|Test Files|Tests:|test failed|pytest|::1|FAILED|test result: FAILED/i, confidence: 0.85 },
];

/**
 * Classify a log into a failure class with a 0..1 confidence score.
 */
export function classify(input: LogInput): { class: FailureClass; confidence: number } {
  const parsed = parseLog(input);
  const haystack = [input.content, ...parsed.errorLines].join('\n');

  for (const rule of RULES) {
    if (rule.pattern.test(haystack)) {
      // Boost confidence when the parser also found a matching location/test
      let confidence = rule.confidence;
      if (rule.class === 'compile' && parsed.file) confidence = Math.min(0.98, confidence + 0.1);
      if (rule.class === 'unit-test' && (parsed.testName || parsed.file)) confidence = Math.min(0.98, confidence + 0.1);
      return { class: rule.class, confidence };
    }
  }
  return { class: 'unknown', confidence: 0.2 };
}
