import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseLog } from '../src/parser.js';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (n: string) => readFileSync(join(here, '..', 'fixtures', n), 'utf8');

describe('parseLog', () => {
  it('extracts file from compile fixture', () => {
    const p = parseLog({ content: fixture('compile.log') });
    expect(p.file).toBe('src/app.ts');
    expect(p.errorLines.length).toBeGreaterThan(0);
  });

  it('extracts test name from unit-test fixture', () => {
    const p = parseLog({ content: fixture('unit-test.log') });
    expect(p.testName).toBe('should add numbers');
    expect(p.file).toBe('src/app.test.ts');
  });

  it('extracts error lines from dependency fixture', () => {
    const p = parseLog({ content: fixture('dependency.log') });
    expect(p.errorLines.length).toBeGreaterThan(0);
  });

  it('extracts step from infra fixture', () => {
    const p = parseLog({ content: fixture('infra.log') });
    expect(p.step).toBe('npm ci');
  });

  it('extracts timeout error lines', () => {
    const p = parseLog({ content: fixture('timeout.log') });
    expect(p.errorLines.some((l) => /timeout/i.test(l))).toBe(true);
  });
});

describe('python test extraction', () => {
  it('extracts file and test name from pytest logs', () => {
    const p = parseLog({ content: fixture('python-test.log') });
    expect(p.file).toBe('tests/test_math.py');
    expect(p.testName).toBe('test_add');
  });
});
