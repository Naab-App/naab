import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { parseEnvFile, patchEnvFileContent } from './lib/parse-env-file.mjs';
import { resolveAuthEnv } from './lib/auth-env.mjs';
import { runMain } from './lib/script-utils.mjs';

runMain(async () => {
  const { values: { file: filePath } } = parseArgs({ options: { file: { type: 'string' } } });
  const jwtPrivateKey = process.env.JWT_PRIVATE_KEY;
  const jwks = process.env.JWKS;

  if (!filePath) {
    console.error('Usage: JWT_PRIVATE_KEY=... JWKS=... bun scripts/patch-bootstrap-auth-env.mjs --file <path>');
    process.exit(1);
  }

  if (!jwtPrivateKey || !jwks) {
    console.error('JWT_PRIVATE_KEY and JWKS must be set in the environment.');
    process.exit(1);
  }

  const original = await readFile(filePath, 'utf8');
  const before = parseEnvFile(original);
  const resolved = resolveAuthEnv({ jwtPrivateKey, jwks });
  const updates = { JWT_PRIVATE_KEY: resolved.jwtPrivateKey, JWKS: resolved.jwks };
  const { content, changed } = patchEnvFileContent(original, updates);

  if (!changed) {
    console.log('UNCHANGED');
    return;
  }

  await writeFile(filePath, content, 'utf8');
  console.log(`CHANGED ${Object.keys(updates).filter((key) => before.get(key) !== updates[key]).join(',')}`);
});
