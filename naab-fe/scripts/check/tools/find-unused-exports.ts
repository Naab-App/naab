import { existsSync, readFileSync, statSync } from 'node:fs';
import {
  dirname,
  extname,
  join,
  normalize,
  relative,
  resolve
} from 'node:path';
import {
  isAlwaysUsedSourceFile,
  toPosixPath
} from './shared/source-entry-patterns';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');

const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'] as const;
const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/build/',
  '/.cache/',
  '/convex-dist/',
  '/.convex-source/',
  '/eslint-local-rules/'
] as const;

type ExportKind =
  | 'function'
  | 'const'
  | 'let'
  | 'var'
  | 'class'
  | 'interface'
  | 'type'
  | 'enum'
  | 'namespace'
  | 'default'
  | 'reexport-namespace';

const EXPORT_KIND_ORDER: ExportKind[] = [
  'function',
  'const',
  'let',
  'var',
  'class',
  'interface',
  'type',
  'enum',
  'namespace',
  'reexport-namespace',
  'default'
];

interface OwnExport {
  name: string;
  kind: ExportKind;
  line: number;
}

interface NamedReExport {
  exposedName: string;
  originalName: string;
  source: string;
}

interface NamespaceReExport {
  exposedName: string;
  source: string;
}

interface FileExports {
  own: Map<string, OwnExport>;
  namedReExports: NamedReExport[];
  wildcardReExports: { source: string }[];
  namespaceReExports: NamespaceReExport[];
}

interface ImportRecord {
  source: string;
  resolved: string | null;
  named: { imported: string; local: string }[];
  defaultLocal: string | null;
  namespaceLocal: string | null;
  isSideEffectOnly: boolean;
  isDynamic: boolean;
}

interface CliOptions {
  json: boolean;
  filterKinds: Set<ExportKind> | null;
  filterPath: string | null;
  showLines: boolean;
  limit: number | null;
}

interface UnusedExport {
  file: string;
  name: string;
  kind: ExportKind;
  line: number;
}

function parseCliArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    json: argv.includes('--json'),
    filterKinds: null,
    filterPath: null,
    showLines: !argv.includes('--no-lines'),
    limit: null
  };
  for (const arg of argv) {
    if (arg.startsWith('--kinds=')) {
      options.filterKinds = new Set(
        arg.slice(8).split(',').filter(Boolean) as ExportKind[]
      );
    } else if (arg.startsWith('--path=')) {
      options.filterPath = arg.slice(7);
    } else if (arg.startsWith('--limit=')) {
      const value = Number.parseInt(arg.slice(8), 10);
      if (!Number.isNaN(value) && value > 0) options.limit = value;
    }
  }
  return options;
}

const toPosix = toPosixPath;

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

const isAlwaysUsedFile = isAlwaysUsedSourceFile;

function isCodeFile(filePath: string): boolean {
  return CODE_EXTENSIONS.includes(
    extname(filePath) as (typeof CODE_EXTENSIONS)[number]
  );
}

function tallyKinds(items: Iterable<{ kind: ExportKind }>): Map<ExportKind, number> {
  const counts = new Map<ExportKind, number>();
  for (const { kind } of items) {
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return counts;
}

async function listFiles(pattern: string): Promise<string[]> {
  const files: string[] = [];
  for await (const file of new Bun.Glob(pattern).scan({
    cwd: repoRoot,
    onlyFiles: true
  })) {
    const fullPath = normalize(join(repoRoot, file));
    if (!isIgnoredPath(file) && existsSync(fullPath)) files.push(fullPath);
  }
  return files.sort();
}

function resolveImportPath(
  specifier: string,
  importer: string,
  codeFiles: Set<string>
): string | null {
  if (specifier === 'sonner') {
    const sonnerPath = normalize(
      join(srcRoot, 'components', 'ui', 'sonner.tsx')
    );
    return codeFiles.has(sonnerPath) ? sonnerPath : null;
  }
  if (specifier.startsWith('@/')) {
    return resolveFromBase(join(srcRoot, specifier.slice(2)), codeFiles);
  }
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    return resolveFromBase(resolve(dirname(importer), specifier), codeFiles);
  }
  return null;
}

function resolveFromBase(
  basePath: string,
  codeFiles: Set<string>
): string | null {
  const pick = (paths: string[]) => {
    for (const candidate of paths) {
      const normalized = normalize(candidate);
      if (codeFiles.has(normalized)) return normalized;
    }
    return null;
  };
  const indexPaths = CODE_EXTENSIONS.map((ext) => join(basePath, `index${ext}`));
  const hit = pick([
    ...CODE_EXTENSIONS.map((ext) => `${basePath}${ext}`),
    ...indexPaths
  ]);
  if (hit) return hit;
  if (!existsSync(basePath)) return null;
  try {
    return statSync(basePath).isDirectory() ? pick(indexPaths) : null;
  } catch {
    return null;
  }
}

function stripComments(source: string): string {
  let result = '';
  let i = 0;
  let stringChar: string | null = null;
  let inTemplate = false;
  const templateExprStack: number[] = [];

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (stringChar) {
      result += ch;
      if (ch === '\\' && i + 1 < source.length) {
        result += source[i + 1];
        i += 2;
        continue;
      }
      if (ch === stringChar) stringChar = null;
      i += 1;
      continue;
    }

    if (inTemplate) {
      if (ch === '\\' && i + 1 < source.length) {
        result += ch + source[i + 1];
        i += 2;
        continue;
      }
      if (ch === '`') {
        result += ch;
        inTemplate = false;
        i += 1;
        continue;
      }
      if (ch === '$' && next === '{') {
        result += '${';
        templateExprStack.push(1);
        inTemplate = false;
        i += 2;
        continue;
      }
      result += ch;
      i += 1;
      continue;
    }

    if (templateExprStack.length > 0) {
      if (ch === '{') {
        templateExprStack[templateExprStack.length - 1] += 1;
      } else if (ch === '}') {
        templateExprStack[templateExprStack.length - 1] -= 1;
        if (templateExprStack[templateExprStack.length - 1] === 0) {
          templateExprStack.pop();
          inTemplate = true;
          result += ch;
          i += 1;
          continue;
        }
      }
    }

    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (
        i < source.length &&
        !(source[i] === '*' && source[i + 1] === '/')
      ) {
        if (source[i] === '\n') result += '\n';
        i += 1;
      }
      i += 2;
      continue;
    }

    if (ch === '"' || ch === "'") {
      stringChar = ch;
      result += ch;
      i += 1;
      continue;
    }

    if (ch === '`') {
      inTemplate = true;
      result += ch;
      i += 1;
      continue;
    }

    result += ch;
    i += 1;
  }

  return result;
}

function lineNumberAt(source: string, index: number): number {
  return (source.slice(0, index).match(/\n/g) ?? []).length + 1;
}

function collectTopLevelBindings(source: string, start: number): string[] {
  const names: string[] = [];
  const len = source.length;
  let i = start;
  let depth = 0;
  let expectName = true;
  let stringChar: string | null = null;
  let inTemplate = false;
  const templateExprStack: number[] = [];

  const tryReadIdentifier = (): string | null => {
    while (i < len && /[ \t]/.test(source[i])) i += 1;
    const startIdx = i;
    while (i < len && /[\w$]/.test(source[i])) i += 1;
    if (i === startIdx) return null;
    return source.slice(startIdx, i);
  };

  while (i < len) {
    const ch = source[i];

    if (stringChar) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === stringChar) stringChar = null;
      i += 1;
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '`') {
        inTemplate = false;
        i += 1;
        continue;
      }
      if (ch === '$' && source[i + 1] === '{') {
        templateExprStack.push(1);
        inTemplate = false;
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }

    if (depth === 0 && (ch === ';' || ch === '\n')) {
      if (ch === ';') return names;
      if (!expectName) {
        let j = i - 1;
        while (j >= 0 && /[ \t]/.test(source[j])) j -= 1;
        const prev = j >= 0 ? source[j] : '';
        if (prev && !/[,=+\-*/<>!&|?:.([{]/.test(prev)) return names;
      }
      i += 1;
      continue;
    }

    if (depth === 0 && expectName && /[\w$]/.test(ch)) {
      const name = tryReadIdentifier();
      if (name && name !== 'as' && name !== 'satisfies') names.push(name);
      expectName = false;
      continue;
    }

    if (ch === '(' || ch === '[' || ch === '{') {
      depth += 1;
      i += 1;
      continue;
    }
    if (ch === ')' || ch === ']' || ch === '}') {
      if (templateExprStack.length > 0 && ch === '}') {
        templateExprStack[templateExprStack.length - 1] -= 1;
        if (templateExprStack[templateExprStack.length - 1] === 0) {
          templateExprStack.pop();
          inTemplate = true;
          i += 1;
          continue;
        }
      }
      depth -= 1;
      if (depth < 0) return names;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      stringChar = ch;
      i += 1;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      i += 1;
      continue;
    }
    if (depth === 0 && ch === ',') {
      expectName = true;
      i += 1;
      continue;
    }

    i += 1;
  }

  return names;
}

function splitNamedClause(
  clause: string
): { imported: string; local: string }[] {
  return clause.split(',').flatMap((part) => {
    const trimmed = part.trim().replace(/^type\s+/, '').trim();
    if (!trimmed) return [];
    const asMatch = trimmed.match(/^([\w$]+)\s+as\s+([\w$]+)$/);
    if (asMatch) return [{ imported: asMatch[1], local: asMatch[2] }];
    const match = trimmed.match(/^([\w$]+)$/);
    return match ? [{ imported: match[1], local: match[1] }] : [];
  });
}

function importRecord(
  source: string,
  overrides: Partial<ImportRecord> = {}
): ImportRecord {
  return {
    source,
    resolved: null,
    named: [],
    defaultLocal: null,
    namespaceLocal: null,
    isSideEffectOnly: false,
    isDynamic: false,
    ...overrides
  };
}

function parseImports(source: string): ImportRecord[] {
  const records: ImportRecord[] = [];
  let match: RegExpExecArray | null;

  const sideEffectRe = /^[ \t]*import\s+(['"])([^'"]+)\1[ \t]*;?[ \t]*$/gm;
  while ((match = sideEffectRe.exec(source))) {
    records.push(importRecord(match[2], { isSideEffectOnly: true }));
  }

  const staticRe = /import\s+(?:type\s+)?([\s\S]+?)\s+from\s+(['"])([^'"]+)\2/g;
  while ((match = staticRe.exec(source))) {
    const clause = match[1].trim();
    const src = match[3];
    let defaultLocal: string | null = null;
    let namespaceLocal: string | null = null;
    let named: { imported: string; local: string }[] = [];
    let remaining = clause;
    const defaultMatch = remaining.match(/^([\w$]+)\s*(?:,\s*)?/);
    if (
      defaultMatch &&
      !remaining.startsWith('{') &&
      !remaining.startsWith('*')
    ) {
      defaultLocal = defaultMatch[1];
      remaining = remaining.slice(defaultMatch[0].length).trim();
    }
    if (remaining.startsWith('*')) {
      const nsMatch = remaining.match(/^\*\s+as\s+([\w$]+)/);
      if (nsMatch) namespaceLocal = nsMatch[1];
    } else if (remaining.startsWith('{')) {
      const braceEnd = remaining.indexOf('}');
      if (braceEnd > -1) named = splitNamedClause(remaining.slice(1, braceEnd));
    }
    records.push(importRecord(src, { named, defaultLocal, namespaceLocal }));
  }

  const dynamicRe = /(?:import|require)\s*\(\s*(['"])([^'"]+)\1\s*\)/g;
  while ((match = dynamicRe.exec(source))) {
    records.push(importRecord(match[2], { isDynamic: true }));
  }

  return records;
}

function parseExports(source: string): FileExports {
  const result: FileExports = {
    own: new Map(),
    namedReExports: [],
    wildcardReExports: [],
    namespaceReExports: []
  };

  const addOwn = (name: string, kind: ExportKind, index: number): void => {
    if (!result.own.has(name)) {
      result.own.set(name, { name, kind, line: lineNumberAt(source, index) });
    }
  };

  const patterns: { regex: RegExp; kind: ExportKind }[] = [
    {
      regex: /^[ \t]*export\s+(?:async\s+)?function\s*\*?\s+([\w$]+)/gm,
      kind: 'function'
    },
    {
      regex: /^[ \t]*export\s+(?:abstract\s+)?class\s+([\w$]+)/gm,
      kind: 'class'
    },
    { regex: /^[ \t]*export\s+interface\s+([\w$]+)/gm, kind: 'interface' },
    { regex: /^[ \t]*export\s+enum\s+([\w$]+)/gm, kind: 'enum' },
    {
      regex: /^[ \t]*export\s+(?:declare\s+)?namespace\s+([\w$]+)/gm,
      kind: 'namespace'
    },
    { regex: /^[ \t]*export\s+type\s+([\w$]+)\s*[<=]/gm, kind: 'type' }
  ];

  for (const { regex, kind } of patterns) {
    regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(source))) addOwn(m[1], kind, m.index);
  }

  const multiBindingRe = /^[ \t]*export\s+(const|let|var)\s+/gm;
  let m: RegExpExecArray | null;
  while ((m = multiBindingRe.exec(source))) {
    for (const binding of collectTopLevelBindings(source, m.index + m[0].length)) {
      addOwn(binding, 'const', m.index);
    }
  }

  const defaultRe = /^[ \t]*export\s+default\s+/gm;
  while ((m = defaultRe.exec(source))) addOwn('default', 'default', m.index);

  const namedExportRe =
    /^[ \t]*export\s+(?:type\s+)?\{([^}]+)\}(?:\s*from\s+(['"])([^'"]+)\2)?/gm;
  while ((m = namedExportRe.exec(source))) {
    const entries = splitNamedClause(m[1]);
    if (m[3]) {
      for (const entry of entries) {
        result.namedReExports.push({
          exposedName: entry.local,
          originalName: entry.imported,
          source: m[3]
        });
      }
    } else {
      for (const entry of entries) addOwn(entry.local, 'const', m.index);
    }
  }

  const wildcardRe =
    /^[ \t]*export\s+(?:type\s+)?\*(?:\s+as\s+([\w$]+))?\s+from\s+(['"])([^'"]+)\2/gm;
  while ((m = wildcardRe.exec(source))) {
    if (m[1]) {
      result.namespaceReExports.push({ exposedName: m[1], source: m[3] });
      addOwn(m[1], 'reexport-namespace', m.index);
    } else {
      result.wildcardReExports.push({ source: m[3] });
    }
  }

  return result;
}

const options = parseCliArgs(process.argv.slice(2));

const allRepoFiles = await listFiles('**/*');
const codeFiles = allRepoFiles.filter(isCodeFile);
const codeFileSet = new Set(codeFiles);

const fileSources = new Map<string, string>();
const fileExports = new Map<string, FileExports>();
const fileImports = new Map<string, ImportRecord[]>();

for (const file of codeFiles) {
  if (!existsSync(file)) continue;
  const stripped = stripComments(readFileSync(file, 'utf8'));
  fileSources.set(file, stripped);
  fileExports.set(file, parseExports(stripped));
  fileImports.set(
    file,
    parseImports(stripped).map((record) => ({
      ...record,
      resolved: resolveImportPath(record.source, file, codeFileSet)
    }))
  );
}

const usedExports = new Set<string>();

function exposedNamesOf(
  file: string,
  visited: Set<string> = new Set()
): Set<string> {
  if (visited.has(file)) return new Set();
  visited.add(file);

  const exports = fileExports.get(file);
  const names = new Set<string>();
  if (!exports) return names;

  for (const name of exports.own.keys()) names.add(name);
  for (const r of exports.namedReExports) names.add(r.exposedName);
  for (const r of exports.namespaceReExports) names.add(r.exposedName);

  for (const r of exports.wildcardReExports) {
    const resolved = resolveImportPath(r.source, file, codeFileSet);
    if (!resolved) continue;
    for (const sub of exposedNamesOf(resolved, visited)) names.add(sub);
  }

  return names;
}

function markExportUsed(
  file: string,
  name: string,
  visited: Set<string> = new Set()
): void {
  const key = `${file}:${name}`;
  if (visited.has(key)) return;
  visited.add(key);
  usedExports.add(key);

  const exports = fileExports.get(file);
  if (!exports || exports.own.has(name)) return;

  for (const r of exports.namedReExports) {
    if (r.exposedName === name) {
      const resolved = resolveImportPath(r.source, file, codeFileSet);
      if (resolved) markExportUsed(resolved, r.originalName, visited);
      return;
    }
  }

  for (const r of exports.wildcardReExports) {
    const resolved = resolveImportPath(r.source, file, codeFileSet);
    if (!resolved) continue;
    if (exposedNamesOf(resolved).has(name)) markExportUsed(resolved, name, visited);
  }
}

function markAllExportsUsed(file: string): void {
  for (const name of exposedNamesOf(file)) markExportUsed(file, name);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function processNamespaceImport(
  importerSource: string,
  localName: string,
  resolvedFile: string
): void {
  const accessed = new Set<string>();
  const dotRe = new RegExp(`\\b${escapeRegex(localName)}\\.([\\w$]+)`, 'g');
  let m: RegExpExecArray | null;
  while ((m = dotRe.exec(importerSource))) accessed.add(m[1]);

  const indexedRe = new RegExp(
    `\\b${escapeRegex(localName)}\\[\\s*['"]([\\w$]+)['"]\\s*\\]`,
    'g'
  );
  while ((m = indexedRe.exec(importerSource))) accessed.add(m[1]);

  if (accessed.size === 0) {
    markAllExportsUsed(resolvedFile);
    return;
  }
  for (const name of accessed) markExportUsed(resolvedFile, name);
}

function applyImportUsage(file: string, markDynamicAsAll: boolean): void {
  const imports = fileImports.get(file) ?? [];
  const source = fileSources.get(file) ?? '';
  for (const record of imports) {
    if (!record.resolved || record.isSideEffectOnly) continue;
    if (record.isDynamic) {
      if (markDynamicAsAll) markAllExportsUsed(record.resolved);
      continue;
    }
    if (record.defaultLocal) markExportUsed(record.resolved, 'default');
    for (const entry of record.named) {
      markExportUsed(record.resolved, entry.imported);
    }
    if (record.namespaceLocal) {
      processNamespaceImport(source, record.namespaceLocal, record.resolved);
    }
  }
}

for (const file of codeFiles) applyImportUsage(file, true);
for (const file of codeFiles) {
  if (isAlwaysUsedFile(file)) markAllExportsUsed(file);
}

const forcedEntryImporters = [
  normalize(join(repoRoot, 'src/main.tsx')),
  normalize(join(repoRoot, 'server.ts')),
  normalize(join(repoRoot, 'src/routes/_app.tsx')),
  normalize(join(repoRoot, 'src/routes/_admin.tsx')),
  normalize(join(repoRoot, 'src/routes/_auth.tsx')),
  normalize(join(repoRoot, 'src/utils/core/route-intent-warmup.ts')),
  normalize(join(repoRoot, 'src/components/common/tag-combobox/tag-combobox.tsx')),
  normalize(
    join(repoRoot, 'src/components/pages/_app/staff-detail/permission-constants.ts')
  ),
  normalize(
    join(
      repoRoot,
      'src/components/pages/_app/side-bar/navigation-links/navigation-link/navigation-link.tsx'
    )
  )
].filter((file) => codeFileSet.has(file));

for (const importer of forcedEntryImporters) applyImportUsage(importer, false);

const unused: UnusedExport[] = [];
let totalExports = 0;

for (const [file, exports] of fileExports) {
  const reportUnused = !isAlwaysUsedFile(file);
  for (const ownExport of exports.own.values()) {
    totalExports += 1;
    if (!reportUnused) continue;
    if (usedExports.has(`${file}:${ownExport.name}`)) continue;
    if (options.filterKinds && !options.filterKinds.has(ownExport.kind)) continue;
    if (options.filterPath && !toPosix(file).includes(options.filterPath)) continue;
    unused.push({
      file,
      name: ownExport.name,
      kind: ownExport.kind,
      line: ownExport.line
    });
  }
}

unused.sort((left, right) => {
  const fileCmp = left.file.localeCompare(right.file);
  return fileCmp !== 0 ? fileCmp : left.line - right.line;
});

const limited = options.limit ? unused.slice(0, options.limit) : unused;
const formatRelative = (filePath: string) => toPosix(relative(repoRoot, filePath));

if (options.json) {
  const byKind = Object.fromEntries(tallyKinds(unused));
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        totalFiles: codeFiles.length,
        totalExports,
        unusedCount: unused.length,
        byKind,
        unused: limited.map((item) => ({
          file: formatRelative(item.file),
          name: item.name,
          kind: item.kind,
          line: item.line
        }))
      },
      null,
      2
    )
  );
} else {
  const byKind = tallyKinds(unused);
  console.log(`Scanned ${codeFiles.length} files | ${totalExports} exports`);
  console.log(`Unused exports: ${unused.length}`);
  if (byKind.size > 0) {
    console.log('By kind:');
    for (const kind of EXPORT_KIND_ORDER) {
      const count = byKind.get(kind);
      if (count) console.log(`  - ${kind}: ${count}`);
    }
  }
  console.log();

  if (unused.length === 0) {
    console.log('No unused exports found.');
  } else {
    let currentFile: string | null = null;
    for (const item of limited) {
      if (item.file !== currentFile) {
        currentFile = item.file;
        console.log(formatRelative(item.file));
      }
      const linePart = options.showLines ? ` :${item.line}` : '';
      console.log(`  - ${item.name} [${item.kind}]${linePart}`);
    }
    if (options.limit && unused.length > options.limit) {
      console.log();
      console.log(
        `... ${unused.length - options.limit} more (use --limit=N or remove --limit to see all)`
      );
    }
  }
}
