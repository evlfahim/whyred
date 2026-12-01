import { describe, it, expect } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const bin = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../bin/whyred.js');
const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../core/fixtures');

const CLASSES = ['compile', 'unit-test', 'dependency', 'infra', 'timeout', 'unknown'];

function assertSchema(v: any) {
  expect(v).toBeTypeOf('object');
  expect(CLASSES).toContain(v.class);
  expect(typeof v.confidence).toBe('number');
  expect(v.confidence).toBeGreaterThanOrEqual(0);
  expect(v.confidence).toBeLessThanOrEqual(1);
  expect(typeof v.summary).toBe('string');
  expect(v.summary.length).toBeGreaterThan(0);
  if (v.failingFile !== undefined) expect(typeof v.failingFile).toBe('string');
  if (v.failingTest !== undefined) expect(typeof v.failingTest).toBe('string');
  if (v.failingStep !== undefined) expect(typeof v.failingStep).toBe('string');
  if (v.repro !== undefined) {
    expect(typeof v.repro.command).toBe('string');
    expect(v.repro.command.length).toBeGreaterThan(0);
    if (v.repro.rationale !== undefined) expect(typeof v.repro.rationale).toBe('string');
  }
}

describe('CLI end-to-end', () => {
  it('emits schema-valid JSON with a repro command for every fixture', { timeout: 60000 }, async () => {
    const files = (await readdir(fixturesDir)).filter((f) => f.endsWith('.log'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const { stdout } = await run('node', [bin, 'explain', path.join(fixturesDir, f), '--json']);
      const v = JSON.parse(stdout);
      assertSchema(v);
      expect(v.repro, `${f} should have a repro command`).toBeDefined();
      expect(v.repro.command.length).toBeGreaterThan(0);
    }
  });

  it('produces the expected repro command for the compile fixture', async () => {
    const { stdout } = await run('node', [bin, 'explain', path.join(fixturesDir, 'compile.log'), '--json']);
    const v = JSON.parse(stdout);
    expect(v.class).toBe('compile');
    expect(v.repro.command).toMatch(/tsc|npm|cargo|go/);
  });

  it('produces the expected repro command for the unit-test fixture', async () => {
    const { stdout } = await run('node', [bin, 'explain', path.join(fixturesDir, 'unit-test.log'), '--json']);
    const v = JSON.parse(stdout);
    expect(v.class).toBe('unit-test');
    expect(v.repro.command).toMatch(/npm test|pytest|go test|cargo test/);
  });
});
