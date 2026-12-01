import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { explain } from '../src/index.js';

const fixture = (name: string) =>
  readFileSync(join(__dirname, '..', 'fixtures', name), 'utf8');

describe('explain', () => {
  it('compile fixture: verdict + repro', () => {
    const v = explain({ content: fixture('compile.log'), source: 'compile.log' });
    expect(v.class).toBe('compile');
    expect(v.summary.length).toBeGreaterThan(0);
    expect(v.repro?.command).toBeTruthy();
    expect(v.failingFile).toBeTruthy();
  });

  it('unit-test fixture: verdict + repro', () => {
    const v = explain({ content: fixture('unit-test.log'), source: 'unit-test.log' });
    expect(v.class).toBe('unit-test');
    expect(v.failingTest).toBeTruthy();
    expect(v.repro?.command).toMatch(/npm test|pytest|go test/);
  });

  it('dependency fixture: repro is an install command', () => {
    const v = explain({ content: fixture('dependency.log'), source: 'dependency.log' });
    expect(v.class).toBe('dependency');
    expect(v.repro?.command).toMatch(/npm ci|npm install|pip|cargo|go mod/);
  });

  it('infra fixture: verdict + repro', () => {
    const v = explain({ content: fixture('infra.log'), source: 'infra.log' });
    expect(v.class).toBe('infra');
    expect(v.repro?.command).toBeTruthy();
  });

  it('timeout fixture: verdict + repro', () => {
    const v = explain({ content: fixture('timeout.log'), source: 'timeout.log' });
    expect(v.class).toBe('timeout');
    expect(v.repro?.command).toBeTruthy();
  });

  it('unknown fixture: still returns a verdict', () => {
    const v = explain({ content: 'something weird happened' });
    expect(v.class).toBe('unknown');
    expect(v.summary).toBeTruthy();
  });
});
