import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');
const targetFile = path.join(
  projectRoot,
  'convex',
  'lib',
  'naabBackendVersion.generated.ts'
);
const version = `be-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;

writeFileSync(
  targetFile,
  [`export const NAAB_BACKEND_DEPLOY_VERSION = '${version}';`, ''].join('\n'),
  'utf8'
);

process.stdout.write(`Naab backend version: ${version}\n`);

