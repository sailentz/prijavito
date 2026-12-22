#!/usr/bin/env node
// Fails (exit code 1) while any {{OPERATOR_...}} placeholder is left in
// shared/src/operator.ts. Run before every production release:
//   npm run check:operator
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'shared', 'src', 'operator.ts');
const text = readFileSync(file, 'utf8');
const left = [...new Set(text.match(/\{\{OPERATOR_[A-Z_]+\}\}/g) ?? [])];

if (left.length > 0) {
  console.error('Operator details are not filled in yet. Replace these placeholders in shared/src/operator.ts:');
  for (const p of left) console.error(`  ${p}`);
  process.exit(1);
}
console.log('Operator details are complete.');
