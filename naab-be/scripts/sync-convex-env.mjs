import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { formatEnvKeyValue, parseEnvFile } from './lib/parse-env-file.mjs';
import { resolveAuthEnv } from './lib/auth-env.mjs';
import { errorMessage, projectRootFrom } from './lib/script-utils.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = projectRootFrom(import.meta.url);
const sourceFile = path.resolve(projectRoot, process.argv[2] ?? '.env');

const deploymentEnvKeys = new Set([
  'SITE_URL',
  'AWS_SES_REGION',
  'AWS_SES_ACCESS_KEY_ID',
  'AWS_SES_SECRET_ACCESS_KEY',
  'AWS_SES_FROM_EMAIL',
  'AUTH_GOOGLE_ID',
  'AUTH_GOOGLE_SECRET',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'NAAB_PUBLIC_APP_URL',
  'NOTION_BUG_REPORTS_TOKEN',
  'NOTION_BUG_REPORTS_DATABASE_ID',
  'JWT_PRIVATE_KEY',
  'JWKS',
  'AWS_REGION',
  'AWS_S3_BUCKET',
  'BOOTSTRAP_BUCKET',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'S3_PUBLIC_URL_BASE',
  'NAAB_PERF_LOGS',
  'NAAB_PERF_LOG_THRESHOLD_MS',
  'OPENROUTER_API_KEY',
  'OPENROUTER_MODEL'
]);

let source;
try {
  source = readFileSync(sourceFile, 'utf8');
} catch (error) {
  console.error(`Could not read ${path.relative(projectRoot, sourceFile)}.`);
  throw error;
}

const selectedKeys = [];
const selectedValues = new Map();
const remember = (key, value) => {
  if (!selectedValues.has(key)) selectedKeys.push(key);
  selectedValues.set(key, value);
};

for (const [key, value] of parseEnvFile(source)) {
  if (deploymentEnvKeys.has(key)) remember(key, value);
}

if (selectedValues.get('JWT_PRIVATE_KEY')?.trim() || selectedValues.get('JWKS')?.trim()) {
  try {
    const resolved = resolveAuthEnv({
      jwtPrivateKey: selectedValues.get('JWT_PRIVATE_KEY'),
      jwks: selectedValues.get('JWKS')
    });
    remember('JWT_PRIVATE_KEY', resolved.jwtPrivateKey);
    remember('JWKS', resolved.jwks);
  } catch (error) {
    console.error(errorMessage(error));
    process.exit(1);
  }
}

const selectedLines = selectedKeys.map(
  (key) => `${key}=${formatEnvKeyValue(key, selectedValues.get(key) ?? '')}`
);

if (!selectedLines.length) {
  console.error(`No Convex function env vars found in ${path.relative(projectRoot, sourceFile)}.`);
  process.exit(1);
}

const tempDir = mkdtempSync(path.join(tmpdir(), 'naab-convex-env-'));
const tempFile = path.join(tempDir, 'env');

try {
  writeFileSync(tempFile, `${selectedLines.join('\n')}\n`, 'utf8');
  console.log(
    `Syncing Convex function env from ${path.relative(projectRoot, sourceFile)}: ${selectedKeys.join(', ')}`
  );
  const result = spawnSync(
    process.execPath,
    [path.join(scriptDir, 'convex-cli.mjs'), 'env', 'set', '--from-file', tempFile, '--force'],
    { cwd: projectRoot, stdio: 'inherit' }
  );
  if (result.error) throw result.error;
  if (result.signal) process.kill(process.pid, result.signal);
  process.exit(result.status ?? 1);
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
