import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '../..');

async function listDir(dirRel: string) {
  const dir = resolve(ROOT, dirRel);
  const entries = await readdir(dir, { withFileTypes: true });
  const files = entries.filter((e) => e.isFile()).map((e) => e.name);
  const useStart = files.filter((n) => n.startsWith('use-'));
  const renamed = files.filter((n) => !n.startsWith('use-'));
  console.log(`${dirRel}:`);
  console.log(`  total files: ${files.length}`);
  console.log(`  starts with use-: ${useStart.length}`);
  if (useStart.length) {
    for (const n of useStart.slice(0, 10)) console.log(`    ${n}`);
    if (useStart.length > 10) console.log(`    ... and ${useStart.length - 10} more`);
  }
  console.log(`  renamed/other: ${renamed.length}`);
}

await listDir('src/hooks/common');
await listDir('src/hooks/core');
await listDir('src/hooks/common/big-calendar');
await listDir('src/hooks/pages/_auth');
