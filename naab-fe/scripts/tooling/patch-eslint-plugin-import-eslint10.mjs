/**
 * eslint-plugin-import@2.32.0 calls `'sourceType' in context.parserOptions` before checking
 * that `parserOptions` exists. ESLint 10 leaves `parserOptions` undefined in flat-config runs,
 * which crashes rules like `import/no-default-export`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../..');
const target = path.join(
  root,
  'node_modules/eslint-plugin-import/lib/core/sourceType.js'
);

let contents;

try {
  contents = fs.readFileSync(target, 'utf8');
} catch {
  process.exit(0);
}

const broken =
  " */function sourceType(context) {if ('sourceType' in context.parserOptions) {return context.parserOptions.sourceType;}";
const fixed =
  " */function sourceType(context) {if (context.parserOptions&&typeof context.parserOptions==='object'&&'sourceType' in context.parserOptions) {return context.parserOptions.sourceType;}";

if (contents.includes(fixed) || !contents.includes(broken)) {
  process.exit(0);
}

fs.writeFileSync(target, contents.replace(broken, fixed), 'utf8');
