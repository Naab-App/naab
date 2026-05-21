import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseEnvFile } from './lib/parse-env-file.mjs';
import { projectRootFrom, runMain } from './lib/script-utils.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = projectRootFrom(import.meta.url);
const envPath = path.join(projectRoot, '.env');

runMain(async () => {
  let envContent;
  try {
    envContent = await readFile(envPath, 'utf8');
  } catch {
    console.error(`Could not read ${path.relative(projectRoot, envPath)}.`);
    process.exit(1);
  }

  const env = parseEnvFile(envContent);
  const siteUrl = env.get('CONVEX_SITE_URL') ?? env.get('CONVEX_SITE_ORIGIN');
  const jwks = env.get('JWKS');

  if (!siteUrl) {
    console.error('Set CONVEX_SITE_URL or CONVEX_SITE_ORIGIN in naab-be/.env');
    process.exit(1);
  }

  if (!jwks) {
    console.error('Set JWKS in naab-be/.env (run bun run auth:keys if needed).');
    process.exit(1);
  }

  const result = spawnSync(
    process.execPath,
    [path.join(scriptDir, 'verify-convex-site-auth.mjs'), '--site-url', siteUrl, '--jwks', jwks],
    { stdio: 'inherit' }
  );
  process.exit(result.status ?? 1);
});
