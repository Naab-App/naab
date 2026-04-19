import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '../..');
const file = resolve(ROOT, 'src/stores/global.ts');

console.log('writing test to:', file);

const original = await Bun.file(file).text();
console.log('original size:', original.length);

const newContent = original.replace(
  '@/hooks/core/use-appearance-sync',
  '@/hooks/core/appearance-sync'
);
console.log('changed?', newContent !== original);
console.log('new size:', newContent.length);

const bytesWritten = await Bun.write(file, newContent);
console.log('bytes written:', bytesWritten);

const reread = await Bun.file(file).text();
console.log('reread size:', reread.length);
console.log(
  'still has use-appearance-sync?',
  reread.includes('use-appearance-sync')
);
console.log(
  'now has appearance-sync (no use-)?',
  reread.includes('hooks/core/appearance-sync')
);
