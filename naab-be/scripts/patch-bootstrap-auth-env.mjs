import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { parseEnvFile, patchEnvFileContent } from './lib/parse-env-file.mjs';
import { resolveAuthEnv } from './lib/auth-env.mjs';

async function main() {
  const args = parseArgs({
    options: {
      file: { type: 'string' }
    }
  });

  const filePath = args.values.file;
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
  const updates = {
    JWT_PRIVATE_KEY: resolved.jwtPrivateKey,
    JWKS: resolved.jwks
  };
  const { content, changed } = patchEnvFileContent(original, updates);

  if (!changed) {
    console.log('UNCHANGED');
    return;
  }

  await writeFile(filePath, content, 'utf8');

  const touchedKeys = Object.keys(updates).filter(
    (key) => before.get(key) !== updates[key]
  );

  console.log(`CHANGED ${touchedKeys.join(',')}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
