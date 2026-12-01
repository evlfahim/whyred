import type { LogInput, Verdict } from './types.js';
import { explain } from './verdict.js';

export interface SummaryArtifact {
  /** Markdown summary suitable for GITHUB_STEP_SUMMARY */
  markdown: string;
  /** Machine-readable artifact */
  json: {
    source?: string;
    verdict: Verdict;
    generatedAt: string;
  };
}

function escapeMd(s: string): string {
  // Only escape characters that are meaningful in plain markdown text.
  // Punctuation like - . ! ( ) # + is left as-is to avoid noisy output.
  return s.replace(/([\\`*_[\]])/g, (c) => `\\${c}`);
}

/**
 * Build a GitHub Actions / PR summary artifact from CI output.
 * The markdown is suitable for appending to $GITHUB_STEP_SUMMARY.
 */
export function buildSummaryArtifact(input: LogInput): SummaryArtifact {
  const verdict = explain({ ...input, format: 'github-actions' });
  const v = verdict;
  const lines: string[] = [];
  lines.push('## WhyRed verdict');
  lines.push('');
  lines.push(`**${v.class === 'unknown' ? '❓' : '✗'} ${escapeMd(v.summary)}**`);
  lines.push('');
  lines.push(`- **Class:** \`${v.class}\` (confidence ${(v.confidence * 100).toFixed(0)}%)`);
  if (v.failingStep) lines.push(`- **Step:** ${escapeMd(v.failingStep)}`);
  if (v.failingFile) lines.push(`- **File:** \`${v.failingFile}\``);
  if (v.failingTest) lines.push(`- **Test:** ${escapeMd(v.failingTest)}`);
  if (v.repro) {
    lines.push('');
    lines.push('**Next repro:**');
    lines.push('');
    lines.push('```sh');
    lines.push(v.repro.command);
    lines.push('```');
    if (v.repro.rationale) lines.push(`_${escapeMd(v.repro.rationale)}_`);
  }
  if (input.source) lines.push('', `_Source: ${escapeMd(input.source)}_`);

  return {
    markdown: lines.join('\n'),
    json: {
      source: input.source,
      verdict: v,
      generatedAt: new Date().toISOString(),
    },
  };
}
