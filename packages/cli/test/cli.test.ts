import { describe, it, expect } from 'vitest';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const run = promisify(execFile);
const bin = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../bin/whyred.js');
const fixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../core/fixtures');

function runStdin(args: string[], input: string): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn('node', [bin, ...args], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
    child.stdin.write(input);
    child.stdin.end();
  });
}

describe('whyred CLI', () => {
  it('prints verdict + repro for a fixture (text)', async () => {
    const { stdout } = await run('node', [bin, 'explain', path.join(fixtures, 'compile.log')]);
    expect(stdout).toMatch(/Compile failed/);
    expect(stdout).toMatch(/repro:/);
  });

  it('outputs valid JSON with class/confidence/repro', async () => {
    const { stdout } = await run('node', [bin, 'explain', path.join(fixtures, 'unit-test.log'), '--json']);
    const v = JSON.parse(stdout);
    expect(v.class).toBe('unit-test');
    expect(v.confidence).toBeGreaterThan(0);
    expect(v.repro.command).toBeTruthy();
  });

  it('reads from stdin with "-"', async () => {
    const content = await readFile(path.join(fixtures, 'dependency.log'), 'utf8');
    const { code, stdout } = await runStdin(['explain', '-', '--json'], content);
    expect(code).toBe(0);
    const v = JSON.parse(stdout);
    expect(v.class).toBe('dependency');
  });

  it('exits non-zero on missing file', async () => {
    await expect(run('node', [bin, 'explain', '/nonexistent/nope.log'])).rejects.toThrow();
  });
});
