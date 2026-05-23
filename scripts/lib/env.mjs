import { existsSync, readFileSync } from 'node:fs';
import { parseEnvFile } from '../../naab-be/scripts/lib/parse-env-file.mjs';

export { parseEnvFile } from '../../naab-be/scripts/lib/parse-env-file.mjs';

export function loadEnvFiles(...filePaths) {
  const env = {};

  for (const filePath of filePaths) {
    if (!existsSync(filePath)) {
      continue;
    }

    for (const [key, value] of parseEnvFile(readFileSync(filePath, 'utf8'))) {
      env[key] ??= value;
    }
  }

  return env;
}
