/**
 * eslint-plugin-import@2.32.0 evaluates `'sourceType' in context.parserOptions` without ensuring
 * `parserOptions` is an object first. ESLint 10 drops the legacy `parserOptions` field on flat
 * config runs, which crashes rules like `import/no-default-export`.
 *
 * Published `lib/core/sourceType.js` varies in formatting between installs; patching the exact
 * unsafe expression keeps this idempotent across minified/multiline layouts.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../..');
const fePackageJson = path.join(root, 'naab-fe/package.json');
const requireFromFe = createRequire(fePackageJson);

/** @type {string} */
let target;
try {
  const pkgDir = path.dirname(
    requireFromFe.resolve('eslint-plugin-import/package.json')
  );
  target = path.join(pkgDir, 'lib/core/sourceType.js');
} catch {
  process.exit(0);
}

/** @type {string} */
let contents;

try {
  contents = fs.readFileSync(target, 'utf8');
} catch {
  process.exit(0);
}

const unsafe =
  "if ('sourceType' in context.parserOptions) {return context.parserOptions.sourceType;}";
const safe =
  "if (context.parserOptions && typeof context.parserOptions === 'object' && 'sourceType' in context.parserOptions) {return context.parserOptions.sourceType;}";

if (contents.includes(safe)) {
  process.exit(0);
}
if (!contents.includes(unsafe)) {
  process.exit(0);
}

fs.writeFileSync(target, contents.replace(unsafe, safe), 'utf8');
