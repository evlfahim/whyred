#!/usr/bin/env node
import('tsx/esm/api').then(async ({ tsImport }) => {
  await tsImport('../src/cli.ts', import.meta.url);
}).catch((err) => {
  console.error('whyred: failed to start:', err.message ?? err);
  process.exit(1);
});
