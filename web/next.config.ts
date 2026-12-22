import type { NextConfig } from 'next';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// While operator details are placeholders the site runs in pre-launch mode:
// no operator line in the footer, and the privacy and terms pages say they
// will be published before launch (see lib/prelaunch.ts). CI checks that no
// {{OPERATOR_...}} placeholder ever reaches a built page.
// PRIJAVI_STRICT=1 restores the hard stop (refuse to build).
if (process.env.PRIJAVI_STRICT === '1') {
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
