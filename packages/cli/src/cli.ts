import { readFile, writeFile } from 'node:fs/promises';
import { Command } from 'commander';
import { explain, buildSummaryArtifact } from '@whyred/core';
import type { Verdict } from '@whyred/core';

const program = new Command();

program
  .name('whyred')
  .description('Local-first CI failure explainer: turn raw logs into a one-line why-red verdict')
  .version('0.1.0');

program
  .command('explain')
  .description('Explain a CI log (file path, or "-" for stdin)')
  .argument('<logfile>', 'Path to a CI log file, or "-" to read from stdin')
  .option('--json', 'Output the verdict as JSON')
  .option('--format <format>', 'Output format: text or json', 'text')
  .action(async (logfile: string, opts: { json?: boolean; format: string }) => {
    const format = opts.json ? 'json' : opts.format;
    if (format !== 'text' && format !== 'json') {
      console.error(`whyred: unknown format "${format}" (expected text or json)`);
      process.exit(2);
    }

    let content: string;
    let source: string;
    try {
      if (logfile === '-') {
        content = await readStdin();
        source = 'stdin';
      } else {
        content = await readFile(logfile, 'utf8');
        source = logfile;
      }
    } catch (err) {
      console.error(`whyred: cannot read log "${logfile}": ${(err as Error).message}`);
      process.exit(1);
    }

    const verdict = explain({ content, source, format: 'auto' });

    if (format === 'json') {
      console.log(JSON.stringify(verdict, null, 2));
    } else {
      console.log(formatText(verdict));
    }
  });

function readStdin(): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    process.stdin.on('data', (c: Buffer | string) => chunks.push(typeof c === 'string' ? Buffer.from(c) : c));
    process.stdin.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    process.stdin.on('error', reject);
  });
}

function formatText(v: Verdict): string {
  const lines: string[] = [];
  lines.push(`✗ ${v.summary}`);
  lines.push(`  class: ${v.class} (confidence ${(v.confidence * 100).toFixed(0)}%)`);
  if (v.failingStep) lines.push(`  step: ${v.failingStep}`);
  if (v.failingFile) lines.push(`  file: ${v.failingFile}`);
  if (v.failingTest) lines.push(`  test: ${v.failingTest}`);
  if (v.repro) {
    lines.push(`  repro: ${v.repro.command}`);
    if (v.repro.rationale) lines.push(`  why: ${v.repro.rationale}`);
  }
  return lines.join('\n');
}

program
  .command('summary')
  .description('Build a GitHub Actions/PR summary artifact from CI output')
  .argument('<logfile>', 'Path to a CI log file, or "-" to read from stdin')
  .option('--out <file>', 'Write the markdown summary to this file')
  .option('--json-out <file>', 'Write the JSON artifact to this file')
  .option('--json', 'Print the JSON artifact to stdout')
  .action(async (logfile: string, opts: { out?: string; jsonOut?: string; json?: boolean }) => {
    let content: string;
    let source: string;
    try {
      if (logfile === '-') {
        content = await readStdin();
        source = 'stdin';
      } else {
        content = await readFile(logfile, 'utf8');
        source = logfile;
      }
    } catch (err) {
      console.error(`whyred: cannot read log "${logfile}": ${(err as Error).message}`);
      process.exit(1);
    }

    const artifact = buildSummaryArtifact({ content, source, format: 'github-actions' });

    if (opts.out) await writeFile(opts.out, artifact.markdown, 'utf8');
    if (opts.jsonOut) await writeFile(opts.jsonOut, JSON.stringify(artifact.json, null, 2), 'utf8');

    if (opts.json) {
      console.log(JSON.stringify(artifact.json, null, 2));
    } else if (!opts.out && !opts.jsonOut) {
      console.log(artifact.markdown);
    }
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(`whyred: ${err.message ?? err}`);
  process.exit(1);
});
