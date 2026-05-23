import { readFileSync } from 'node:fs';
import path from 'node:path';
import { CONVEX_FUNCTION_DEPLOY_REQUIRED_KEYS } from './lib/convex-function-env-keys.mjs';
import { parseEnvFile } from './lib/parse-env-file.mjs';
import { projectRootFrom, runMain } from './lib/script-utils.mjs';

runMain(() => {
  const projectRoot = projectRootFrom(import.meta.url);
  const sourceArg = process.argv[2];
  if (!sourceArg) {
    console.error('Usage: bun scripts/check-convex-function-env.mjs <env-file>');
    process.exit(1);
  }

  const sourceFile = path.resolve(projectRoot, sourceArg);
  let source;
  try {
    source = readFileSync(sourceFile, 'utf8');
  } catch {
    console.error(`Could not read ${path.relative(projectRoot, sourceFile)}.`);
    process.exit(1);
  }

  const parsed = parseEnvFile(source);
  const missingKeys = CONVEX_FUNCTION_DEPLOY_REQUIRED_KEYS.filter((key) => !parsed.has(key));

  if (missingKeys.length > 0) {
    console.error(`Missing Convex function env values: ${missingKeys.join(' ')}`);
    process.exit(1);
  }
});
