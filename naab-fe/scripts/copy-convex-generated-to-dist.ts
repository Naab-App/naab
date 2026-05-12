/**
 * After `bunx tsc -p tsconfig.convex-emit.json`, copy runtime + declaration artifacts from
 * `.convex-source/convex/_generated` into `convex-dist/convex/_generated` so
 * `@convex-be/_generated/*` resolves for the main `tsconfig`.
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const repoRoot = resolve(import.meta.dir, '..');
const genSrc = resolve(repoRoot, '.convex-source', 'convex', '_generated');
const genDest = resolve(repoRoot, 'convex-dist', 'convex', '_generated');

if (!existsSync(genSrc)) {
  console.error(
    `Missing ${genSrc}. Run sync:convex or ensure .convex-source/convex/_generated exists.`
  );
  process.exit(1);
}

mkdirSync(genDest, { recursive: true });
for (const name of [
  'api.d.ts',
  'dataModel.d.ts',
  'server.d.ts',
  'api.js',
  'server.js'
] as const) {
  copyFileSync(resolve(genSrc, name), resolve(genDest, name));
}

process.stdout.write(
  `Copied .convex-source/convex/_generated to convex-dist/convex/_generated\n`
);
