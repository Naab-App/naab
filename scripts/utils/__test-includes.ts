import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '../..');

const SOURCE_GLOBS = [
  'src/**/*.{ts,tsx,js,jsx,mjs,cjs}',
  'scripts/**/*.{ts,tsx,js,jsx,mjs,cjs}'
];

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

const target =
  'src/components/common/data-table/advanced-filters/advanced-filter-builder.tsx';
let found = false;
let total = 0;
let matchedAdvancedFilters = 0;

for (const pattern of SOURCE_GLOBS) {
  const glob = new Bun.Glob(pattern);
  for await (const rel of glob.scan({ cwd: ROOT, onlyFiles: true })) {
    total++;
    const normalized = toPosix(rel);
    if (normalized.includes('advanced-filter')) {
      matchedAdvancedFilters++;
    }
    if (normalized.endsWith('advanced-filter-builder.tsx')) {
      const ignoreHit = SOURCE_IGNORES.find((p) => normalized.includes(p));
      console.log('candidate. eq?', normalized === target, 'ignored by:', ignoreHit, 'normalized:', JSON.stringify(normalized));
    }
    if (SOURCE_IGNORES.some((p) => normalized.includes(p))) continue;
    if (normalized === target) {
      found = true;
      console.log('FOUND via pattern', pattern, '->', rel);
    }
  }
}

console.log('total files scanned:', total);
console.log('advanced-filter* files seen:', matchedAdvancedFilters);
console.log('found?', found);
