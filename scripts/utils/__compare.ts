import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '../..');

const a = resolve(ROOT, 'src/hooks/common/use-debounce.ts');
const b = resolve(ROOT, 'src/hooks/common/debounce.ts');

const aText = await Bun.file(a).text();
const bText = await Bun.file(b).text();

console.log('a (use-debounce.ts) length:', aText.length);
console.log('b (debounce.ts) length:', bText.length);
console.log('content equal?', aText === bText);
console.log('---');
console.log(aText);
