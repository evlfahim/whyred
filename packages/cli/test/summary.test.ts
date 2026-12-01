import { describe, it, expect } from 'vitest';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const bin = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../bin/whyred.js');
const fixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../core/fixtures');

describe('whyred summary', () => {
  it('prints markdown summary to stdout', async () => {
    const { stdout } = await run('node', [bin, 'summary', path.join(fixtures, 'github-actions.log')]);
    expect(stdout).toMatch(/WhyRed verdict/);
    expect(stdout).toMatch(/Next repro/);
  });

  it('writes markdown and JSON artifacts to files', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'whyred-summary-'));
    try {
      const md = path.join(dir, 'summary.md');
      const json = path.join(dir, 'summary.json');
      await run('node', [bin, 'summary', path.join(fixtures, 'unit-test.log'), '--out', md, '--json-out', json]);
      const mdContent = await readFile(md, 'utf8');
      const jsonContent = JSON.parse(await readFile(json, 'utf8'));
      expect(mdContent).toMatch(/WhyRed verdict/);
      expect(jsonContent.verdict.class).toBe('unit-test');
      expect(jsonContent.generatedAt).toBeTruthy();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('emits JSON artifact with --json', async () => {
    const { stdout } = await run('node', [bin, 'summary', path.join(fixtures, 'compile.log'), '--json']);
    const artifact = JSON.parse(stdout);
    expect(artifact.verdict.class).toBe('compile');
    expect(artifact.json ?? artifact).toBeTruthy();
  });
});
