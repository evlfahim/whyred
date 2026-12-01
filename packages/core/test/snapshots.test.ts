import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { explain, parseLog, classify } from '../src/index.js';

const fixturesDir = join(__dirname, '..', 'fixtures');
const fixtures = readdirSync(fixturesDir).filter((f) => f.endsWith('.log')).sort();

describe('fixture corpus snapshots', () => {
  for (const f of fixtures) {
    it(`${f}: parse/classify/explain snapshot`, () => {
      const content = readFileSync(join(fixturesDir, f), 'utf8');
      const input = { content, source: f };
      expect(parseLog(input)).toMatchSnapshot();
      expect(classify(input)).toMatchSnapshot();
      expect(explain(input)).toMatchSnapshot();
    });
  }
});
