import type { LogInput } from './types.js';

export interface ParsedLog {
  lines: string[];
  /** Failing CI step/job name, if detected */
  step?: string;
  /** Failing file path, if detected */
  file?: string;
  /** Failing test name, if detected */
  testName?: string;
  /** Lines that look like errors */
  errorLines: string[];
}

const FILE_PATTERNS = [
  /([\w./-]+\.(?:ts|tsx|js|jsx|py|go|rs|java|rb|cs|c|cpp|h|hpp|kt|swift|vue|svelte|css|json|yml|yaml|toml|md))\((\d+),(\d+)\)/,
  /([\w./-]+\.(?:ts|tsx|js|jsx|py|go|rs|java|rb|cs|c|cpp|h|hpp|kt|swift|vue|svelte|css|json|yml|yaml|toml|md)):(\d+):(\d+)/,
  /(?:FAIL|PASS|Error|error)[^\n]*?([\w./-]+\.(?:ts|tsx|js|jsx|py|go|rs|java|rb|cs|c|cpp|h|hpp|kt|swift|vue|svelte|css|json|yml|yaml|toml|md))/,
];

const ERROR_LINE_RE = /(error|failed|fail|exception|fatal|ERR!|##\[error\]|timeout|cannot|unable|not found|ECONNREFUSED|exit code|AssertionError|TS\d{4})/i;

function extractFile(lines: string[]): string | undefined {
  for (const line of lines) {
    for (const re of FILE_PATTERNS) {
      const m = line.match(re);
      if (m && m[1] && !/^(FAIL|PASS|Error|error|npm|Run|Test)$/i.test(m[1])) {
        return m[1];
      }
    }
  }
  return undefined;
}

function extractStep(lines: string[]): string | undefined {
  let currentGroup: string | undefined;
  let failingGroup: string | undefined;
  let firstGroup: string | undefined;
  for (const line of lines) {
    const group = line.match(/^##\[group\]\s*(.+)$/i);
    if (group) {
      currentGroup = group[1].trim();
      if (!firstGroup) firstGroup = currentGroup;
      continue;
    }
    const run = line.match(/^Run\s+(.+)$/i);
    if (run && !currentGroup) {
      currentGroup = run[1].trim();
      if (!firstGroup) firstGroup = currentGroup;
      continue;
    }
    const err = line.match(/^##\[error\]/i);
    if (err && currentGroup) failingGroup = currentGroup;
  }
  if (failingGroup) return failingGroup;
  if (firstGroup) return firstGroup;
  for (const line of lines) {
    const run = line.match(/^(?:##\[group\]|Run)\s*(.+)$/i);
    if (run) return run[1].trim();
    const err = line.match(/^##\[error\]\s*(.+)$/i);
    if (err) return err[1].trim();
  }
  return undefined;
}

function extractPythonTest(lines: string[]): { file?: string; testName?: string } {
  for (const line of lines) {
    const m = line.match(/([\w./-]+\.py)::([\w:]+)/);
    if (m) return { file: m[1], testName: m[2] };
  }
  return {};
}

function extractTestName(lines: string[]): string | undefined {
  const py = extractPythonTest(lines);
  if (py.testName) return py.testName;
  for (const line of lines) {
    const m = line.match(/[✕×✗]\s*(.+?)(?:\s*\(\d+ms\))?\s*$/);
    if (m) return m[1].trim();
    const m2 = line.match(/(?:FAIL|✕)\s+(?:\S+\s+)?(.+?)(?:\s*\(\d+ms\))?\s*$/);
    if (m2 && !/\.(ts|tsx|js|jsx|py|go|rs|java|rb|cs|c|cpp|h|hpp|kt|swift|vue|svelte|css|json|yml|yaml|toml|md)$/i.test(m2[1].trim()) && /test|spec|should|it|expect|✕/i.test(m2[1])) return m2[1].trim();
  }
  return undefined;
}

export function parseLog(input: LogInput): ParsedLog {
  const lines = input.content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const errorLines = lines.filter((l) => ERROR_LINE_RE.test(l)).slice(0, 20);
  const py = extractPythonTest(lines);
  return {
    lines,
    step: extractStep(lines),
    file: py.file ?? extractFile(lines),
    testName: py.testName ?? extractTestName(lines),
    errorLines,
  };
}
