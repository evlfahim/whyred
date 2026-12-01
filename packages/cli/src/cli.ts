import { readFile } from 'node:fs/promises';
import { Command } from 'commander';
import { explain } from '@whyred/core';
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

program.parseAsync(process.argv).catch((err) => {
  console.error(`whyred: ${err.message ?? err}`);
  process.exit(1);
});
