export type FailureClass =
  | 'compile'
  | 'unit-test'
  | 'dependency'
  | 'infra'
  | 'timeout'
  | 'unknown';

export interface LogInput {
  /** Raw log content */
  content: string;
  /** Optional source label (file path, URL, "stdin") for display/artifacts */
  source?: string;
  /** Optional hint about the log format */
  format?: 'auto' | 'github-actions' | 'generic';
}

export interface ReproCommand {
  /** The exact command to re-run */
  command: string;
  /** Why this command was chosen */
  rationale?: string;
}

export interface Verdict {
  /** Classified failure class */
  class: FailureClass;
  /** 0..1 confidence in the classification */
  confidence: number;
  /** One-line why-red summary */
  summary: string;
  /** Failing file path, if detected */
  failingFile?: string;
  /** Failing test name, if detected */
  failingTest?: string;
  /** Failing CI step/job name, if detected */
  failingStep?: string;
  /** Next repro command, if one can be derived */
  repro?: ReproCommand;
}
