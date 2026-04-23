import fs from 'node:fs';
import path from 'node:path';

const srcRoot = path.join(process.cwd(), 'src');
const binding = "@/lib/convex/convex-react-bindings";

function processFile(filePath) {
  if (filePath.endsWith('convex-loose-client-hooks.ts')) {
    return 0;
  }
  let s = fs.readFileSync(filePath, 'utf8');
  const orig = s;
  const lines = s.split(/\r?\n/);
  const out = [];
  for (const line of lines) {
    const m = line.match(
      /^(\s*)import\s+(type\s+)?\{([^}]+)\}\s+from\s+['"]convex\/react['"];?\s*$/
    );
    if (!m) {
      out.push(line);
      continue;
    }
    const indent = m[1];
    const isType = m[2] ?? '';
    const spec = m[3];
    if (isType) {
      out.push(line);
      continue;
    }
    const items = spec.split(',').map((x) => x.trim());
    const loose = [];
    const keep = [];
    for (const item of items) {
      if (!item) {
        continue;
      }
      const name = item.replace(/\s+as\s+.+$/, '').trim();
      if (name === 'useQuery' || name === 'useMutation') {
        loose.push(item);
      } else {
        keep.push(item);
      }
    }
    if (loose.length === 0) {
      out.push(line);
      continue;
    }
    if (keep.length) {
      out.push(`${indent}import { ${keep.join(', ')} } from 'convex/react';`);
    }
    out.push(
      `${indent}import { ${loose.join(', ')} } from '${binding}';`
    );
  }
  s = out.join('\n');
  if (s !== orig) {
    fs.writeFileSync(filePath, s, 'utf8');
    return 1;
  }
  return 0;
}

function walk(d) {
  let n = 0;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      n += walk(p);
    } else if (/\.(ts|tsx)$/.test(e.name) && p.includes(`${path.sep}src${path.sep}`)) {
      n += processFile(p);
    }
  }
  return n;
}

const n = walk(srcRoot);
console.log('updated files', n);
