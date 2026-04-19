import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '../..');

const SOURCE_GLOBS = ['src/**/*.{ts,tsx,js,jsx,mjs,cjs}'];

const SOURCE_IGNORES = [
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.git',
  '.opencode',
  'routeTree.gen',
  '@types/generated'
];

function toPosix(p: string): string {
  return p.replace(/\\/g, '/');
}

const targets = [
  'src/hooks/common/index.ts',
  'src/components/common/data-table/advanced-filters/advanced-filter-builder.tsx',
  'src/components/ui/avatar.tsx',
  'src/stores/global.ts'
];

const seen = new Set<string>();
for (const pattern of SOURCE_GLOBS) {
  const glob = new Bun.Glob(pattern);
  for await (const rel of glob.scan({ cwd: ROOT, onlyFiles: true })) {
    const normalized = toPosix(rel);
    if (targets.includes(normalized)) {
      const ignoreHit = SOURCE_IGNORES.find((p) => normalized.includes(p));
      seen.add(normalized);
      console.log(`scanned ${normalized} ignored-by=${ignoreHit ?? 'NO'}`);
    }
  }
}

for (const t of targets) {
  if (!seen.has(t)) console.log(`NOT scanned: ${t}`);
}
