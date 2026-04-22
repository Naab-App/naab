import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appData = path.join(__dirname, '..', 'src', 'lib', 'app-data');
const domain = path.join(__dirname, '..', 'src', 'lib', 'domain-types');

const skip = new Set(['common']);

for (const name of fs.readdirSync(appData)) {
  if (skip.has(name)) continue;
  const typesPath = path.join(appData, name, 'types.ts');
  const domainPath = path.join(domain, `${name}.ts`);
  if (fs.existsSync(typesPath) && fs.existsSync(domainPath)) {
    fs.writeFileSync(
      typesPath,
      `export * from '@/lib/domain-types/${name}';\n`
    );
    process.stdout.write(`${name}\n`);
  }
}
