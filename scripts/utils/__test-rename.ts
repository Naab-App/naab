import { rename } from 'node:fs/promises';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '../..');

const old = resolve(ROOT, 'src/hooks/common/use-debounce.ts');
const next = resolve(ROOT, 'src/hooks/common/debounce.ts');

console.log('renaming', old);
console.log('to     ', next);
console.log('source exists?', await Bun.file(old).exists());
console.log('dest exists before?', await Bun.file(next).exists());

try {
  await rename(old, next);
  console.log('rename OK');
} catch (err) {
  console.log('rename ERROR:', err);
}

console.log('source exists after?', await Bun.file(old).exists());
console.log('dest exists after?', await Bun.file(next).exists());

// Don't revert this time
