// Shared helpers for the operator scripts. Run them from the project root:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run foi --workspace ops
process.env.TZ = 'Europe/Belgrade';

import { createClient } from '@supabase/supabase-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { missingOperatorFields } from '@prijavi/shared';

export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (Supabase → Project Settings → API).');
    process.exit(1);
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Letters must not go out with placeholder operator details. */
export function requireOperator(): void {
  const missing = missingOperatorFields();
  if (missing.length) {
    console.error(`Operator details missing in shared/src/operator.ts: ${missing.join(', ')}`);
    process.exit(1);
  }
}

export function outDir(name: string): string {
  const dir = join(dirname(fileURLToPath(import.meta.url)), 'out', name);
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function write(dir: string, file: string, content: string): string {
  const path = join(dir, file);
  writeFileSync(path, content, 'utf8');
  return path;
}

export function csv(rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\n') + '\n';
}

export function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

export const FOLLOWUP_SR: Record<string, string> = {
  unanswered: 'građanin nije javio',
  replied: 'odgovorili su',
  officer_came: 'milicija je izašla',
  no_reply: 'bez odgovora',
};
