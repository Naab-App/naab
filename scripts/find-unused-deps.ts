import { readFileSync } from 'node:fs';
import { extname, relative, resolve } from 'node:path';

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
}

type DepScope = 'dependencies' | 'devDependencies';

type DetectionReason =
  | 'imported'
  | 'css-import'
  | 'string-ref'
  | 'cli-script'
  | 'types-pair'
  | 'allow-list';

interface DepUsage {
  name: string;
  version: string;
  scope: DepScope;
  reasons: DetectionReason[];
}

interface UnusedDep {
  name: string;
  version: string;
  scope: DepScope;
}

interface CliOptions {
  json: boolean;
  includeDev: boolean;
  includeRuntime: boolean;
  filterScope: DepScope | null;
}

const repoRoot = resolve('.');

const CODE_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs'
]);

const STYLE_EXTENSIONS = new Set(['.css', '.scss', '.sass', '.less', '.pcss']);

const SCAN_GLOBS = [
  'src/**/*',
  'scripts/**/*',
  'eslint-local-rules/**/*',
  '*.{ts,tsx,js,jsx,mjs,cjs}'
] as const;

const STYLE_SCAN_GLOBS = ['src/**/*.{css,scss,sass,less,pcss}'] as const;

const STRING_REF_GLOBS = [
  '*.config.{js,ts,mjs,cjs}',
  'vite.config.{js,ts,mjs,cjs}',
  'eslint.config.{js,ts,mjs,cjs}',
  'prettier.config.{js,ts,mjs,cjs}',
  'tsconfig*.json',
  'components.json',
  '.husky/*',
  'scripts/**/*.{ts,js,mjs,cjs}',
  'eslint-local-rules/**/*.js'
] as const;

const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/build/',
  '/.git/',
  '/.cache/',
  '/.opencode/',
  '/.github/skills/'
] as const;

const IGNORED_FILE_PATTERNS: RegExp[] = [
  /\/routeTree\.gen\.(?:ts|tsx|js|jsx)$/,
  /\/@types\/generated\//
];

// Packages that are always considered used. They are typically declared via
// tsconfig "types", invoked by CLI, or wired up implicitly by other tooling.
const ALWAYS_USED_PATTERNS: RegExp[] = [
  /^@types\//,
  /^husky$/,
  /^typescript$/,
  /^bun-types$/
];

// Maps a script command's leading binary token to the npm package that owns it.
// Used to mark CLI-only deps as used when they appear in package.json scripts.
const CLI_BIN_MAP: Record<string, string> = {
  vite: 'vite',
  tsc: 'typescript',
  eslint: 'eslint',
  prettier: 'prettier',
  husky: 'husky'
};

function parseCliArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    json: argv.includes('--json'),
    includeDev: !argv.includes('--runtime-only'),
    includeRuntime: !argv.includes('--dev-only'),
    filterScope: null
  };

  for (const arg of argv) {
    if (arg === '--scope=dependencies') {
      options.filterScope = 'dependencies';
    }
    if (arg === '--scope=devDependencies') {
      options.filterScope = 'devDependencies';
    }
  }

  return options;
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  if (IGNORED_SEGMENTS.some((segment) => normalized.includes(segment))) {
    return true;
  }

  return IGNORED_FILE_PATTERNS.some((pattern) =>
    pattern.test(toPosix(filePath))
  );
}

function isCodeFile(filePath: string): boolean {
  return CODE_EXTENSIONS.has(extname(filePath));
}

function isStyleFile(filePath: string): boolean {
  return STYLE_EXTENSIONS.has(extname(filePath));
}

async function listFiles(patterns: readonly string[]): Promise<string[]> {
  const seen = new Set<string>();

  for (const pattern of patterns) {
    const glob = new Bun.Glob(pattern);
    for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
      if (!isIgnoredPath(file)) {
        seen.add(file);
      }
    }
  }

  return [...seen].sort();
}

// Extracts the package portion of an import specifier:
//   "react"                  -> "react"
//   "@scope/pkg"             -> "@scope/pkg"
//   "@scope/pkg/sub/path"    -> "@scope/pkg"
//   "pkg/sub"                -> "pkg"
//   "./local", "../x", "@/y" -> null (not an external package)
function extractPackageName(specifier: string): string | null {
  if (!specifier) return null;
  if (specifier.startsWith('.') || specifier.startsWith('/')) return null;
  if (specifier.startsWith('@/') || specifier.startsWith('@shared/')) {
    return null;
  }
  if (specifier.startsWith('node:') || specifier.startsWith('bun:')) {
    return null;
  }
  if (specifier === 'sonner-original') return null;

  if (specifier.startsWith('@')) {
    const segments = specifier.split('/');
    if (segments.length < 2) return null;

    return `${segments[0]}/${segments[1]}`;
  }

  return specifier.split('/')[0];
}

const STATIC_IMPORT_RE =
  /\bimport\s+(?:type\s+)?(?:[\s\S]+?\s+from\s+)?(['"])([^'"\n]+)\1/g;
const SIDE_EFFECT_IMPORT_RE = /^[ \t]*import\s+(['"])([^'"\n]+)\1/gm;
const DYNAMIC_IMPORT_RE = /\bimport\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g;
const REQUIRE_RE = /\brequire\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g;
const RE_EXPORT_RE = /\bexport\s+[\s\S]*?\bfrom\s+(['"])([^'"\n]+)\1/g;

const CSS_AT_RULE_RE =
  /@(?:import|plugin|use|reference|forward|tailwind)\s+(?:url\(\s*)?(['"])([^'"\n]+)\1/g;

function collectImportSpecifiers(source: string): Set<string> {
  const specifiers = new Set<string>();
  const patterns = [
    STATIC_IMPORT_RE,
    SIDE_EFFECT_IMPORT_RE,
    DYNAMIC_IMPORT_RE,
    REQUIRE_RE,
    RE_EXPORT_RE
  ];

  for (const pattern of patterns) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(source))) {
      specifiers.add(match[2]);
    }
  }

  return specifiers;
}

function collectCssSpecifiers(source: string): Set<string> {
  const specifiers = new Set<string>();
  CSS_AT_RULE_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CSS_AT_RULE_RE.exec(source))) {
    specifiers.add(match[2]);
  }

  return specifiers;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildStringRefRegex(name: string): RegExp {
  const escaped = escapeRegex(name);

  return new RegExp(`(?:['"\`]${escaped}['"\`]|node_modules[\\\\/]${escaped}[\\\\/])`);
}

function firstBinaryFromScript(command: string): string | null {
  const tokens = command.trim().split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    if (token.startsWith('-')) continue;
    if (token === 'bun' || token === 'bunx' || token === 'npx') continue;
    if (token === 'run') continue;
    if (token.endsWith('.ts') || token.endsWith('.js') || token.endsWith('.mjs')) {
      continue;
    }
    if (token.includes('/') || token.includes('\\')) continue;

    return token;
  }

  return null;
}

function isAllowListed(name: string): boolean {
  return ALWAYS_USED_PATTERNS.some((pattern) => pattern.test(name));
}

function basePackageForTypes(name: string): string | null {
  if (!name.startsWith('@types/')) return null;
  const remainder = name.slice('@types/'.length);
  if (!remainder) return null;
  if (remainder.includes('__')) {
    const [scope, pkg] = remainder.split('__');
    if (scope && pkg) return `@${scope}/${pkg}`;
  }

  return remainder;
}

const options = parseCliArgs(process.argv.slice(2));

const packageJsonPath = resolve(repoRoot, 'package.json');
const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as PackageJson;

const declared: DepUsage[] = [];

if (options.includeRuntime) {
  for (const [name, version] of Object.entries(packageJson.dependencies ?? {})) {
    declared.push({ name, version, scope: 'dependencies', reasons: [] });
  }
}

if (options.includeDev) {
  for (const [name, version] of Object.entries(
    packageJson.devDependencies ?? {}
  )) {
    declared.push({ name, version, scope: 'devDependencies', reasons: [] });
  }
}

const declaredByName = new Map<string, DepUsage>();
for (const dep of declared) {
  declaredByName.set(dep.name, dep);
}

const codeFiles = (await listFiles(SCAN_GLOBS)).filter(isCodeFile);
const styleFiles = (await listFiles(STYLE_SCAN_GLOBS)).filter(isStyleFile);
const usedPackages = new Set<string>();
const cssReferencedPackages = new Set<string>();
let scannedFileCount = 0;

for (const file of codeFiles) {
  scannedFileCount += 1;
  const source = readFileSync(file, 'utf8');
  for (const specifier of collectImportSpecifiers(source)) {
    const name = extractPackageName(specifier);
    if (name) usedPackages.add(name);
  }
}

for (const file of styleFiles) {
  scannedFileCount += 1;
  const source = readFileSync(file, 'utf8');
  for (const specifier of collectCssSpecifiers(source)) {
    const name = extractPackageName(specifier);
    if (name) cssReferencedPackages.add(name);
  }
}

for (const dep of declared) {
  if (usedPackages.has(dep.name)) {
    dep.reasons.push('imported');
  }
}

for (const dep of declared) {
  if (dep.reasons.length > 0) continue;
  if (cssReferencedPackages.has(dep.name)) {
    dep.reasons.push('css-import');
  }
}

for (const dep of declared) {
  if (dep.reasons.length > 0) continue;
  if (isAllowListed(dep.name)) {
    dep.reasons.push('allow-list');
  }
}

for (const dep of declared) {
  if (dep.reasons.length > 0) continue;
  const base = basePackageForTypes(dep.name);
  if (base && (usedPackages.has(base) || declaredByName.has(base))) {
    dep.reasons.push('types-pair');
  }
}

for (const [scriptName, command] of Object.entries(packageJson.scripts ?? {})) {
  void scriptName;
  const binary = firstBinaryFromScript(command);
  if (!binary) continue;
  const owner = CLI_BIN_MAP[binary];
  if (!owner) continue;
  const dep = declaredByName.get(owner);
  if (dep && dep.reasons.length === 0) {
    dep.reasons.push('cli-script');
  }
}

const stillUnused = declared.filter((dep) => dep.reasons.length === 0);

if (stillUnused.length > 0) {
  const refFiles = await listFiles(STRING_REF_GLOBS);
  const refSources: string[] = [];
  for (const file of refFiles) {
    try {
      refSources.push(readFileSync(file, 'utf8'));
    } catch {
      // ignore unreadable files
    }
  }

  for (const dep of stillUnused) {
    const regex = buildStringRefRegex(dep.name);
    if (refSources.some((source) => regex.test(source))) {
      dep.reasons.push('string-ref');
    }
  }
}

const filtered = declared.filter((dep) => {
  if (options.filterScope && dep.scope !== options.filterScope) return false;

  return true;
});

const unused: UnusedDep[] = filtered
  .filter((dep) => dep.reasons.length === 0)
  .map((dep) => ({ name: dep.name, version: dep.version, scope: dep.scope }))
  .sort((left, right) => {
    if (left.scope !== right.scope) {
      return left.scope === 'dependencies' ? -1 : 1;
    }

    return left.name.localeCompare(right.name);
  });

const totalDeclared = filtered.length;
const totalDependencies = filtered.filter(
  (dep) => dep.scope === 'dependencies'
).length;
const totalDevDependencies = filtered.filter(
  (dep) => dep.scope === 'devDependencies'
).length;

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        scannedFiles: scannedFileCount,
        totalDeclared,
        totalDependencies,
        totalDevDependencies,
        unusedCount: unused.length,
        unused
      },
      null,
      2
    )
  );
} else {
  console.log(
    `Scanned ${scannedFileCount} files | ${totalDeclared} declared deps (${totalDependencies} runtime, ${totalDevDependencies} dev)`
  );
  console.log(`Unused dependencies: ${unused.length}`);

  if (unused.length === 0) {
    console.log();
    console.log('No unused dependencies found.');
  } else {
    const runtime = unused.filter((dep) => dep.scope === 'dependencies');
    const dev = unused.filter((dep) => dep.scope === 'devDependencies');

    if (runtime.length > 0) {
      console.log();
      console.log(`== dependencies (${runtime.length}) ==`);
      for (const dep of runtime) {
        console.log(`- ${dep.name}@${dep.version}`);
      }
    }

    if (dev.length > 0) {
      console.log();
      console.log(`== devDependencies (${dev.length}) ==`);
      for (const dep of dev) {
        console.log(`- ${dep.name}@${dep.version}`);
      }
    }

    console.log();
    console.log(
      `Tip: review carefully before removing — some packages are used implicitly via build pipelines.`
    );
  }

  void formatRelative;
}

if (unused.length > 0 && !options.json) {
  process.exit(1);
}
