import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { projectRootFrom } from './lib/script-utils.mjs';

const targetFile = path.join(
  projectRootFrom(import.meta.url),
  'convex',
  'lib',
  'naabBackendVersion.generated.ts'
);
const version = `be-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;

writeFileSync(targetFile, `export const NAAB_BACKEND_DEPLOY_VERSION = '${version}';\n`, 'utf8');
process.stdout.write(`Naab backend version: ${version}\n`);
