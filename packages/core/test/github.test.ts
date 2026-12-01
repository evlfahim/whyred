import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSummaryArtifact } from '../src/github.js';

const fixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../fixtures');

describe('buildSummaryArtifact', () => {
  it('renders markdown with verdict, class, repro for a GitHub Actions log', async () => {
    const content = await readFile(path.join(fixtures, 'github-actions.log'), 'utf8');
    const artifact = buildSummaryArtifact({ content, source: 'github-actions.log', format: 'github-actions' });
    expect(artifact.markdown).toMatch(/WhyRed verdict/);
    expect(artifact.markdown).toMatch(/Next repro/);
    expect(artifact.markdown).toMatch(/```sh/);
    expect(artifact.json.verdict.class).toBeTruthy();
    expect(artifact.json.generatedAt).toBeTruthy();
    expect(artifact.json.source).toBe('github-actions.log');
  });

  it('includes failing step/file/test when detected', async () => {
    const content = await readFile(path.join(fixtures, 'unit-test.log'), 'utf8');
    const artifact = buildSummaryArtifact({ content, source: 'unit-test.log' });
    expect(artifact.markdown).toMatch(/Class:/);
    expect(artifact.json.verdict.summary).toBeTruthy();
  });
});

describe('markdown escaping', () => {
  it('does not over-escape punctuation in summary/step/test', async () => {
    const content = await readFile(path.join(fixtures, 'github-actions.log'), 'utf8');
    const artifact = buildSummaryArtifact({ content, source: 'github-actions.log', format: 'github-actions' });
    expect(artifact.markdown).not.toMatch(/\\!/);
    expect(artifact.markdown).not.toMatch(/\\-/);
    expect(artifact.markdown).not.toMatch(/\\\./);
  });
});
