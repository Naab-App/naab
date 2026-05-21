import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const ALWAYS_USED_PATTERNS: RegExp[] = [
  /\/main\.tsx$/,
  /\/server\.ts$/,
  /\/navigation-progress\.tsx$/,
  /\/age-input\.tsx$/,
  /\/tooth-schema\.tsx$/,
  /\/swatch-frame\.tsx$/,
  /\/routeTree\.gen\.ts$/,
  /\/route-data-warmup\.ts$/,
  /\/route-intent-warmup\.ts$/,
  /\/vite-env\.d\.ts$/,
  /\.config\.(?:ts|js|mjs|cjs)$/,
  /\/eslint\.config\.(?:js|ts|mjs|cjs)$/,
  /\/prettier\.config\.(?:js|ts|mjs|cjs)$/,
  /\/scripts\/.*\.(?:ts|tsx|js|jsx|mjs|cjs)$/
];

export function toPosixPath(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

export function isAlwaysUsedSourceFile(filePath: string): boolean {
  return ALWAYS_USED_PATTERNS.some((pattern) =>
    pattern.test(toPosixPath(filePath))
  );
}

export function findNodeModulesDir(startDir: string): string {
  let dir = startDir;

  while (true) {
    const candidate = join(dir, 'node_modules');
    if (existsSync(candidate)) {
      return candidate;
    }

    const parent = dirname(dir);
    if (parent === dir) {
      return candidate;
    }

    dir = parent;
  }
}
