import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(__dirname, '..', 'src', 'lib', 'domain-types');

const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.ts') && f !== 'legacy-query-options.ts');

const omitPattern =
  /export type ([A-Za-z]+) = Omit<\s*UseQueryOptions<([^>]+)>,\s*'queryFn' \| 'queryKey'\s*>;/g;
const omitPattern2 =
  /export type ([A-Za-z]+)<TData> = Omit<\s*UseQueryOptions<TData, unknown>,\s*'queryFn' \| 'queryKey'\s*>;/g;

for (const f of files) {
  if (f === 'auth.ts') continue;
  const p = path.join(dir, f);
  let s = fs.readFileSync(p, 'utf8');
  s = s.replace(
    /import type \{ UseQueryOptions \} from ['"]@tanstack\/react-query['"];\r?\n?/g,
    ''
  );
  s = s.replace(
    /import type \{ UseQueryOptions, ([^}]+) \} from ['"]@tanstack\/react-query['"];\r?\n?/g,
    'import type { $1 } from \'@tanstack/react-query\';\n'
  );
  s = s.replace(/@\/api\/visits\/types/g, '@/lib/domain-types/visits');
  s = s.replace(omitPattern2, 'export type $1<TData> = LegacyDataHookOptions<TData>;');
  s = s.replace(omitPattern, 'export type $1 = LegacyDataHookOptions<$2>;');
  if (s.includes('LegacyDataHookOptions') && !s.includes("legacy-query-options")) {
    s =
      "import type { LegacyDataHookOptions } from './legacy-query-options';\n" + s;
  }
  s = s.replace(
    /import type \{ ([^}]+) \} from ['"]@tanstack\/react-query['"];\r?\n?/g,
    ''
  );
  fs.writeFileSync(p, s);
}
