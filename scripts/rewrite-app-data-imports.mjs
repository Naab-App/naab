import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(__dirname, '..', 'src');

function walk(d) {
  for (const name of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, name.name);
    if (name.isDirectory()) {
      if (name.name === 'node_modules') continue;
      walk(p);
    } else if (/\.(ts|tsx|mts|cts)$/.test(name.name)) {
      let s = fs.readFileSync(p, 'utf8');
      let next = s
        .replace(/from ['"]@\/api['"]/g, "from '@/lib/app-data'")
        .replace(/from ['"]@\/api\//g, "from '@/lib/app-data/");
      if (next !== s) {
        fs.writeFileSync(p, next);
        process.stdout.write(`${path.relative(path.join(__dirname, '..'), p)}\n`);
      }
    }
  }
}
walk(src);
