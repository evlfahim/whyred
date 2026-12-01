import { describe, it, expect } from 'vitest';
import { classify } from '../src/index.js';

describe('classify', () => {
  it('classifies a TypeScript compile error as compile', () => {
    const r = classify({
      content: "src/app.ts(12,5): error TS2322: Type 'string' is not assignable to type 'number'.",
    });
    expect(r.class).toBe('compile');
    expect(r.confidence).toBeGreaterThan(0);
  });

  it('classifies a unit test failure as unit-test', () => {
    const r = classify({
      content: "FAIL src/app.test.ts\n  ✕ should add numbers (12ms)\nAssertionError: expected 3 to equal 4",
    });
    expect(r.class).toBe('unit-test');
  });
});
