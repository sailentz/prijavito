import type { NextConfig } from 'next';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Production deploys (Vercel "production" environment) refuse to build while
// operator details are placeholders. Preview deploys still work.
if (process.env.VERCEL_ENV === 'production' || process.env.PRIJAVI_STRICT === '1') {
  const operator = readFileSync(join(process.cwd(), '..', 'shared', 'src', 'operator.ts'), 'utf8');
  const left = operator.match(/\{\{OPERATOR_[A-Z_]+\}\}/g);
  if (left) throw new Error(`Fill in shared/src/operator.ts first. Missing: ${[...new Set(left)].join(', ')}`);
}

const config: NextConfig = {
  transpilePackages: ['@prijavi/shared'],
  async redirects() {
    // Old-style links ?id=… go to /provera/<id>
    return [{ source: '/provera', has: [{ type: 'query', key: 'id', value: '(?<id>.*)' }], destination: '/provera/:id', permanent: false }];
  },
};

export default config;
