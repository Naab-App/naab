import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CONVEX_FUNCTION_SYNC_KEY_SET } from './lib/convex-function-env-keys.mjs';
import { formatEnvKeyValue, parseEnvFile } from './lib/parse-env-file.mjs';
import { resolveAuthEnv } from './lib/auth-env.mjs';
import {
  errorMessage,
  exitFromSpawnResult,
  projectRootFrom,
  runMain,
  spawnConvexCliSync
} from './lib/script-utils.mjs';

runMain(() => {
  const projectRoot = projectRootFrom(import.meta.url);
  const sourceFile = path.resolve(projectRoot, process.argv[2] ?? '.env');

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
    if (!selectedValues.has(key)) {
      selectedKeys.push(key);
    }
    selectedValues.set(key, value);
  };

  for (const [key, value] of parseEnvFile(source)) {
    if (CONVEX_FUNCTION_SYNC_KEY_SET.has(key)) {
      remember(key, value);
    }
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
    const result = spawnConvexCliSync(projectRoot, [
      'env',
      'set',
      '--from-file',
      tempFile,
      '--force'
    ]);
    exitFromSpawnResult(result);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});
