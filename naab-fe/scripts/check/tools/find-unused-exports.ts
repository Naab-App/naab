import { existsSync, readFileSync, statSync } from 'node:fs';
import {
  dirname,
  extname,
  join,
  normalize,
  relative,
  resolve
} from 'node:path';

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

const ALWAYS_USED_PATTERNS: RegExp[] = [
  /\/main\.tsx$/,
  /\/server\.ts$/,
  /\/navigation-progress\.tsx$/,
  /\/age-input\.tsx$/,
  /\/tooth-schema\.tsx$/,
  /\/swatch-frame\.tsx$/,
  /\/routeTree\.gen\.ts$/,
  /\/route-data-warmup\.ts$/,
  /\/route-intent-warmup\.ts$/,
  /\/vite-env\.d\.ts$/,
  /\.config\.(?:ts|js|mjs|cjs)$/,
  /\/eslint\.config\.(?:js|ts|mjs|cjs)$/,
  /\/prettier\.config\.(?:js|ts|mjs|cjs)$/,
  /\/scripts\/.*\.(?:ts|tsx|js|jsx|mjs|cjs)$/
];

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

interface WildcardReExport {
  source: string;
}

interface NamespaceReExport {
  exposedName: string;
  source: string;
}

interface FileExports {
  own: Map<string, OwnExport>;
  namedReExports: NamedReExport[];
  wildcardReExports: WildcardReExport[];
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
      const kinds = arg
        .slice('--kinds='.length)
        .split(',')
        .filter((v) => !!v);
      options.filterKinds = new Set(kinds as ExportKind[]);
    }
    if (arg.startsWith('--path=')) {
      options.filterPath = arg.slice('--path='.length);
    }
    if (arg.startsWith('--limit=')) {
      const value = Number.parseInt(arg.slice('--limit='.length), 10);
      if (!Number.isNaN(value) && value > 0) options.limit = value;
    }
  }

  return options;
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

function isAlwaysUsedFile(filePath: string): boolean {
  return ALWAYS_USED_PATTERNS.some((pattern) =>
    pattern.test(toPosix(filePath))
  );
}

function isCodeFile(filePath: string): boolean {
  return CODE_EXTENSIONS.includes(
    extname(filePath) as (typeof CODE_EXTENSIONS)[number]
  );
}

async function listFiles(pattern: string): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob(pattern);

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    const fullPath = normalize(join(repoRoot, file));
    if (!isIgnoredPath(file) && existsSync(fullPath)) {
      files.push(fullPath);
    }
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
  const fileCandidates: string[] = [];
  const indexCandidates: string[] = [];

  for (const extension of CODE_EXTENSIONS) {
    fileCandidates.push(`${basePath}${extension}`);
    indexCandidates.push(join(basePath, `index${extension}`));
  }

  for (const candidate of fileCandidates) {
    const normalized = normalize(candidate);
    if (codeFiles.has(normalized)) {
      return normalized;
    }
  }

  for (const candidate of indexCandidates) {
    const normalized = normalize(candidate);
    if (codeFiles.has(normalized)) {
      return normalized;
    }
  }

  if (existsSync(basePath)) {
    try {
      if (statSync(basePath).isDirectory()) {
        for (const candidate of indexCandidates) {
          const normalized = normalize(candidate);
          if (codeFiles.has(normalized)) {
            return normalized;
          }
        }
      }
    } catch {
      return null;
    }
  }

  return null;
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
  let line = 1;
  for (let i = 0; i < index && i < source.length; i += 1) {
    if (source[i] === '\n') line += 1;
  }
  return line;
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
      if (name && name !== 'as' && name !== 'satisfies') {
        names.push(name);
      }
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
  return clause
    .split(',')
    .map((part) => part.trim())
    .filter((v) => !!v)
    .map((part) => part.replace(/^type\s+/, '').trim())
    .filter((v) => !!v)
    .map((part) => {
      const asMatch = part.match(/^([\w$]+)\s+as\s+([\w$]+)$/);
      if (asMatch) return { imported: asMatch[1], local: asMatch[2] };
      const match = part.match(/^([\w$]+)$/);
      if (match) return { imported: match[1], local: match[1] };
      return null;
    })
    .filter((entry): entry is { imported: string; local: string } =>
      Boolean(entry)
    );
}

function parseImports(source: string): ImportRecord[] {
  const records: ImportRecord[] = [];

  const sideEffectRe = /^[ \t]*import\s+(['"])([^'"]+)\1[ \t]*;?[ \t]*$/gm;
  let match: RegExpExecArray | null;
  while ((match = sideEffectRe.exec(source))) {
    records.push({
      source: match[2],
      resolved: null,
      named: [],
      defaultLocal: null,
      namespaceLocal: null,
      isSideEffectOnly: true,
      isDynamic: false
    });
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
      if (braceEnd > -1) {
        named = splitNamedClause(remaining.slice(1, braceEnd));
      }
    }

    records.push({
      source: src,
      resolved: null,
      named,
      defaultLocal,
      namespaceLocal,
      isSideEffectOnly: false,
      isDynamic: false
    });
  }

  const dynamicRe = /(?:import|require)\s*\(\s*(['"])([^'"]+)\1\s*\)/g;
  while ((match = dynamicRe.exec(source))) {
    records.push({
      source: match[2],
      resolved: null,
      named: [],
      defaultLocal: null,
      namespaceLocal: null,
      isSideEffectOnly: false,
      isDynamic: true
    });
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

  function addOwn(name: string, kind: ExportKind, index: number): void {
    if (!result.own.has(name)) {
      result.own.set(name, { name, kind, line: lineNumberAt(source, index) });
    }
  }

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
    while ((m = regex.exec(source))) {
      addOwn(m[1], kind, m.index);
    }
  }

  const multiBindingRe = /^[ \t]*export\s+(const|let|var)\s+/gm;
  let m: RegExpExecArray | null;
  while ((m = multiBindingRe.exec(source))) {
    const start = m.index + m[0].length;
    const bindings = collectTopLevelBindings(source, start);
    for (const binding of bindings) {
      addOwn(binding, 'const', m.index);
    }
  }

  const defaultRe = /^[ \t]*export\s+default\s+/gm;
  while ((m = defaultRe.exec(source))) {
    addOwn('default', 'default', m.index);
  }

  const namedExportRe =
    /^[ \t]*export\s+(?:type\s+)?\{([^}]+)\}(?:\s*from\s+(['"])([^'"]+)\2)?/gm;
  while ((m = namedExportRe.exec(source))) {
    const inside = m[1];
    const fromSource = m[3];
    const entries = splitNamedClause(inside);
    if (fromSource) {
      for (const entry of entries) {
        result.namedReExports.push({
          exposedName: entry.local,
          originalName: entry.imported,
          source: fromSource
        });
      }
    } else {
      for (const entry of entries) {
        addOwn(entry.local, 'const', m.index);
      }
    }
  }

  const wildcardRe =
    /^[ \t]*export\s+(?:type\s+)?\*(?:\s+as\s+([\w$]+))?\s+from\s+(['"])([^'"]+)\2/gm;
  while ((m = wildcardRe.exec(source))) {
    const ns = m[1];
    const src = m[3];
    if (ns) {
      result.namespaceReExports.push({ exposedName: ns, source: src });
      addOwn(ns, 'reexport-namespace', m.index);
    } else {
      result.wildcardReExports.push({ source: src });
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
  if (!existsSync(file)) {
    continue;
  }

  const raw = readFileSync(file, 'utf8');
  const stripped = stripComments(raw);
  fileSources.set(file, stripped);
  fileExports.set(file, parseExports(stripped));

  const imports = parseImports(stripped).map((record) => ({
    ...record,
    resolved: resolveImportPath(record.source, file, codeFileSet)
  }));
  fileImports.set(file, imports);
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
  if (!exports) return;

  if (exports.own.has(name)) return;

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
    const subNames = exposedNamesOf(resolved);
    if (subNames.has(name)) {
      markExportUsed(resolved, name, visited);
    }
  }
}

function markAllExportsUsed(file: string): void {
  const exports = fileExports.get(file);
  if (!exports) return;
  for (const name of exposedNamesOf(file)) {
    markExportUsed(file, name);
  }
  void exports;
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

for (const file of codeFiles) {
  const imports = fileImports.get(file) ?? [];
  const source = fileSources.get(file) ?? '';

  for (const record of imports) {
    if (!record.resolved) continue;

    if (record.isSideEffectOnly) continue;

    if (record.isDynamic) {
      markAllExportsUsed(record.resolved);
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
  normalize(join(repoRoot, 'src/components/common/tag-combobox/use-tag-combobox.ts')),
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

for (const importer of forcedEntryImporters) {
  const imports = fileImports.get(importer) ?? [];
  const source = fileSources.get(importer) ?? '';

  for (const record of imports) {
    if (!record.resolved) continue;
    if (record.isSideEffectOnly) continue;

    if (record.defaultLocal) markExportUsed(record.resolved, 'default');

    for (const entry of record.named) {
      markExportUsed(record.resolved, entry.imported);
    }

    if (record.namespaceLocal) {
      processNamespaceImport(source, record.namespaceLocal, record.resolved);
    }
  }
}

interface UnusedExport {
  file: string;
  name: string;
  kind: ExportKind;
  line: number;
}

const unused: UnusedExport[] = [];
let totalExports = 0;

for (const [file, exports] of fileExports) {
  const isAlwaysUsed = isAlwaysUsedFile(file);
  for (const ownExport of exports.own.values()) {
    totalExports += 1;
    if (isAlwaysUsed) continue;
    const key = `${file}:${ownExport.name}`;
    if (usedExports.has(key)) continue;
    if (options.filterKinds && !options.filterKinds.has(ownExport.kind))
      continue;
    if (options.filterPath && !toPosix(file).includes(options.filterPath))
      continue;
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
  if (fileCmp !== 0) return fileCmp;
  return left.line - right.line;
});

const limited = options.limit ? unused.slice(0, options.limit) : unused;

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

if (options.json) {
  const byKind: Record<string, number> = {};
  for (const item of unused) {
    byKind[item.kind] = (byKind[item.kind] ?? 0) + 1;
  }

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
  const byKind = new Map<ExportKind, number>();
  for (const item of unused) {
    byKind.set(item.kind, (byKind.get(item.kind) ?? 0) + 1);
  }

  console.log(`Scanned ${codeFiles.length} files | ${totalExports} exports`);
  console.log(`Unused exports: ${unused.length}`);
  if (byKind.size > 0) {
    console.log('By kind:');
    const kindOrder: ExportKind[] = [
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
    for (const kind of kindOrder) {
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
