import type { FailureClass, LogInput } from './types.js';

/**
 * Classify a log into a failure class.
 * Stub: always returns 'unknown' until the rules land in step 4.
 */
export function classify(_input: LogInput): { class: FailureClass; confidence: number } {
  return { class: 'unknown', confidence: 0 };
}
