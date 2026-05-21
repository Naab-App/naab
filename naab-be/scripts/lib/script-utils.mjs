import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

export function runMain(main) {
  Promise.resolve(main()).catch((error) => {
    console.error(errorMessage(error));
    process.exit(1);
  });
}

export function projectRootFrom(metaUrl, levelsUp = 1) {
  return path.resolve(path.dirname(fileURLToPath(metaUrl)), ...Array(levelsUp).fill('..'));
}
