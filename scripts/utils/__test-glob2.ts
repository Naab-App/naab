import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '../..');
console.log('ROOT:', ROOT);

const target =
  'src/components/common/data-table/advanced-filters/advanced-filter-builder.tsx';

const patterns = [
  'src/**/*.{ts,tsx,js,jsx,mjs,cjs}',
  'src/**/*.tsx',
  'src/components/**/*.tsx',
  'src/components/common/data-table/advanced-filters/*.tsx',
  '**/advanced-filter-builder.tsx'
];

for (const pattern of patterns) {
  const glob = new Bun.Glob(pattern);
  let count = 0;
  let foundTarget = false;
  for await (const rel of glob.scan({ cwd: ROOT, onlyFiles: true })) {
    count++;
    if (rel.replace(/\\/g, '/') === target) foundTarget = true;
  }
  console.log(`${pattern}: ${count} files, target found: ${foundTarget}`);
}
