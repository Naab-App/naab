import { existsSync, readFileSync } from 'node:fs';
import {
  basename,
  dirname,
  extname,
  join,
  normalize,
  relative,
  resolve,
  sep
} from 'node:path';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const componentsRoot = join(srcRoot, 'components');

const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'] as const;
const DEFAULT_ENTRYPOINTS = [
  'src/main.tsx',
  'src/routeTree.gen.ts',
  'server.ts'
] as const;
const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/.next/',
  '/build/',
  '/coverage/'
] as const;
const TEST_FILE_PATTERN = /\.(test|spec)\.(ts|tsx|js|jsx)$/;
const ALWAYS_LIVE_FILES = new Set(
  [
    'src/main.tsx',
    'src/routeTree.gen.ts',
    'src/styles.css',
    'src/vite-env.d.ts'
  ].map((entry) => normalize(join(repoRoot, entry)))
);

type CandidateKind =
  | 'component'
  | 'hook'
  | 'util'
  | 'schema'
  | 'page'
  | 'store'
  | 'api'
  | 'lib'
  | 'constant'
  | 'integration'
  | 'config'
  | 'type'
  | 'route'
  | 'other';

const KIND_ORDER: CandidateKind[] = [
  'page',
  'route',
  'hook',
  'component',
  'api',
  'store',
  'schema',
  'util',
  'lib',
  'constant',
  'integration',
  'config',
  'type',
  'other'
];

const KIND_LABELS: Record<CandidateKind, string> = {
  component: 'components',
  hook: 'hooks',
  util: 'utils',
  schema: 'schemas',
  page: 'pages',
  store: 'stores',
  api: 'api helpers',
  lib: 'lib helpers',
  constant: 'constants',
  integration: 'integrations',
  config: 'config',
  type: 'types',
  route: 'routes',
  other: 'other'
};

interface Candidate {
  file: string;
  kind: CandidateKind;
  incoming: string[];
  reachable: boolean;
}

interface CliOptions {
  json: boolean;
  includeTests: boolean;
  onlyKinds: Set<CandidateKind> | null;
}

function parseCliArgs(argv: string[]): CliOptions {
  const onlyArg = argv.find((arg) => arg.startsWith('--only='));
  const onlyKinds = onlyArg
    ? new Set(
        onlyArg
          .slice('--only='.length)
          .split(',')
          .map((value) => value.trim())
          .filter((value): value is CandidateKind =>
            KIND_ORDER.includes(value as CandidateKind)
          )
      )
    : null;

  return {
    json: argv.includes('--json'),
    includeTests: argv.includes('--include-tests'),
    onlyKinds: onlyKinds && onlyKinds.size > 0 ? onlyKinds : null
  };
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

async function listFiles(pattern: string): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob(pattern);

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    if (!isIgnoredPath(file)) {
      files.push(normalize(join(repoRoot, file)));
    }
  }

  return files.sort();
}

function isCodeFile(filePath: string): boolean {
  return CODE_EXTENSIONS.includes(
    extname(filePath) as (typeof CODE_EXTENSIONS)[number]
  );
}

function isTestFile(filePath: string): boolean {
  return TEST_FILE_PATTERN.test(basename(filePath));
}

function isUnderSrc(filePath: string): boolean {
  const normalized = normalize(filePath);
  return normalized.startsWith(`${srcRoot}${sep}`);
}

/** Ambient modules — never treated as dead (not imported; pulled in via tsconfig). */
function isAmbientTypeDeclaration(filePath: string): boolean {
  const normalized = toPosix(normalize(filePath));
  return (
    normalized.includes('/@types/') &&
    (normalized.endsWith('.d.ts') || normalized.endsWith('.d.tsx'))
  );
}

function classifyFile(filePath: string): CandidateKind {
  const relativePath = toPosix(relative(srcRoot, filePath));
  const topSegment = relativePath.split('/')[0] ?? '';

  switch (topSegment) {
    case 'components':
      return 'component';
    case 'hooks':
      return 'hook';
    case 'utils':
      return 'util';
    case 'schemas':
      return 'schema';
    case 'pages':
      return 'page';
    case 'stores':
      return 'store';
    case 'api':
      return 'api';
    case 'lib':
      return 'lib';
    case 'constants':
      return 'constant';
    case 'integrations':
      return 'integration';
    case 'config':
      return 'config';
    case '@types':
      return 'type';
    case 'routes':
      return 'route';
    default:
      return 'other';
  }
}

function resolveImportPath(
  specifier: string,
  importer: string,
  codeFiles: Set<string>
): string | null {
  if (specifier === 'sonner') {
    const sonnerPath = normalize(join(componentsRoot, 'ui', 'sonner.tsx'));
    return codeFiles.has(sonnerPath) ? sonnerPath : null;
  }

  if (specifier.startsWith('@/')) {
    return resolveFromBase(join(srcRoot, specifier.slice(2)), codeFiles);
  }

  if (specifier.startsWith('@shared/')) {
    return resolveFromBase(
      join(repoRoot, '..', 'shared', specifier.slice('@shared/'.length)),
      codeFiles
    );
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
  const candidates = [
    basePath,
    ...CODE_EXTENSIONS.map((extension) => `${basePath}${extension}`),
    ...CODE_EXTENSIONS.map((extension) => join(basePath, `index${extension}`))
  ];

  for (const candidate of candidates) {
    const normalized = normalize(candidate);
    if (codeFiles.has(normalized)) {
      return normalized;
    }
  }

  return null;
}

function collectDependencies(
  filePath: string,
  codeFiles: Set<string>
): string[] {
  const content = readFileSync(filePath, 'utf8');
  const dependencies = new Set<string>();
  const importPatterns = [
    /(?:import|export)\s+(?:[^'"`;]+?\s+from\s+)?['"]([^'"]+)['"]/g,
    /import\(\s*['"]([^'"]+)['"]\s*\)/g
  ];

  for (const pattern of importPatterns) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null = null;

    while ((match = pattern.exec(content))) {
      const resolved = resolveImportPath(match[1], filePath, codeFiles);
      if (resolved) {
        dependencies.add(resolved);
      }
    }
  }

  return [...dependencies];
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function findNearestLiveAncestors(
  candidateFile: string,
  reverseGraph: Map<string, string[]>,
  reachable: Set<string>
): string[] {
  const queue = [...(reverseGraph.get(candidateFile) ?? [])];
  const seen = new Set<string>();
  const liveAncestors: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || seen.has(current)) {
      continue;
    }
    seen.add(current);

    if (reachable.has(current)) {
      liveAncestors.push(current);
      continue;
    }

    queue.push(...(reverseGraph.get(current) ?? []));
  }

  return [...new Set(liveAncestors)].sort();
}

const options = parseCliArgs(process.argv.slice(2));

const allRepoFiles = await listFiles('**/*');
const codeFiles = allRepoFiles.filter(isCodeFile);
const codeFileSet = new Set(codeFiles);

const graph = new Map<string, string[]>();
const reverseGraph = new Map<string, string[]>();

for (const filePath of codeFiles) {
  const dependencies = collectDependencies(filePath, codeFileSet);
  graph.set(filePath, dependencies);

  for (const dependency of dependencies) {
    const existing = reverseGraph.get(dependency) ?? [];
    existing.push(filePath);
    reverseGraph.set(dependency, existing);
  }
}

const baseEntrypoints = DEFAULT_ENTRYPOINTS.map((entrypoint) =>
  normalize(join(repoRoot, entrypoint))
)
  .filter((entrypoint) => existsSync(entrypoint))
  .filter((entrypoint) => graph.has(entrypoint));

const testEntrypoints = options.includeTests
  ? codeFiles.filter((filePath) => isUnderSrc(filePath) && isTestFile(filePath))
  : [];

const entrypoints = [...new Set([...baseEntrypoints, ...testEntrypoints])];

const reachable = new Set<string>();
const stack = [...entrypoints];

while (stack.length > 0) {
  const current = stack.pop();
  if (!current || reachable.has(current)) {
    continue;
  }

  reachable.add(current);

  for (const dependency of graph.get(current) ?? []) {
    if (!reachable.has(dependency)) {
      stack.push(dependency);
    }
  }
}

const srcCodeFiles = codeFiles.filter(isUnderSrc);

const candidates = srcCodeFiles
  .filter((filePath) => !ALWAYS_LIVE_FILES.has(filePath))
  .filter((filePath) => !isAmbientTypeDeclaration(filePath))
  .filter((filePath) => !isTestFile(filePath))
  .map<Candidate>((filePath) => {
    const incoming = (reverseGraph.get(filePath) ?? []).filter(
      (importer) => !reachable.has(importer)
    );

    return {
      file: filePath,
      kind: classifyFile(filePath),
      incoming: incoming.sort(),
      reachable: reachable.has(filePath)
    };
  })
  .filter((candidate) => !candidate.reachable)
  .filter(
    (candidate) =>
      options.onlyKinds === null || options.onlyKinds.has(candidate.kind)
  )
  .sort((left, right) => left.file.localeCompare(right.file));

const grouped = new Map<CandidateKind, Candidate[]>();
for (const kind of KIND_ORDER) {
  grouped.set(kind, []);
}
for (const candidate of candidates) {
  grouped.get(candidate.kind)?.push(candidate);
}

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        entrypoints: entrypoints.map(formatRelative),
        includeTests: options.includeTests,
        onlyKinds: options.onlyKinds ? [...options.onlyKinds] : null,
        totals: {
          scanned: srcCodeFiles.length,
          unused: candidates.length,
          byKind: Object.fromEntries(
            KIND_ORDER.map((kind) => [kind, grouped.get(kind)?.length ?? 0])
          )
        },
        unused: candidates.map((candidate) => ({
          file: formatRelative(candidate.file),
          kind: candidate.kind,
          deadIncoming: candidate.incoming.map(formatRelative),
          nearestLiveAncestors: findNearestLiveAncestors(
            candidate.file,
            reverseGraph,
            reachable
          ).map(formatRelative)
        }))
      },
      null,
      2
    )
  );
} else {
  console.log(`Entrypoints: ${entrypoints.map(formatRelative).join(', ')}`);
  console.log(
    `Scanned ${srcCodeFiles.length} src files | unused: ${candidates.length}`
  );
  console.log();

  if (candidates.length === 0) {
    console.log('No unreachable modules found under src.');
  } else {
    for (const kind of KIND_ORDER) {
      const items = grouped.get(kind) ?? [];
      if (items.length === 0) {
        continue;
      }

      console.log(
        `Unreachable ${KIND_LABELS[kind]} (${items.length}):`
      );
      for (const candidate of items) {
        const refs =
          candidate.incoming.length > 0
            ? ` (${candidate.incoming.length} dead ref${candidate.incoming.length === 1 ? '' : 's'})`
            : '';
        console.log(`- ${formatRelative(candidate.file)}${refs}`);
      }
      console.log();
    }
  }

  if (!options.includeTests) {
    console.log(
      'Tip: pass --include-tests to also treat src test files as entrypoints (so test-only modules are not flagged).'
    );
  }
}
