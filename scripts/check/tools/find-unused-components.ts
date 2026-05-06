import { existsSync, readFileSync } from 'node:fs';
import {
  basename,
  dirname,
  extname,
  join,
  normalize,
  relative,
  resolve
} from 'node:path';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const componentsRoot = join(srcRoot, 'components');

const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'] as const;
const DEFAULT_ENTRYPOINTS = ['src/main.tsx', 'server.ts'] as const;
const IGNORED_SEGMENTS = ['/node_modules/', '/dist/', '/.git/'] as const;

type CandidateKind = 'component' | 'support';

interface Candidate {
  file: string;
  kind: CandidateKind;
  incoming: string[];
  reachable: boolean;
}

interface CliOptions {
  json: boolean;
  includeSupport: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  return {
    json: argv.includes('--json'),
    includeSupport: argv.includes('--include-support')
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
    const fullPath = normalize(join(repoRoot, file));
    if (!isIgnoredPath(file) && existsSync(fullPath)) {
      files.push(fullPath);
    }
  }

  return files.sort();
}

function isCodeFile(filePath: string): boolean {
  return CODE_EXTENSIONS.includes(
    extname(filePath) as (typeof CODE_EXTENSIONS)[number]
  );
}

function isComponentCandidate(filePath: string): CandidateKind {
  return extname(filePath) === '.tsx' || extname(filePath) === '.jsx'
    ? 'component'
    : 'support';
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
      join(
        repoRoot,
        'src',
        'lib',
        'shared',
        specifier.slice('@shared/'.length)
      ),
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
  if (!existsSync(filePath)) {
    return [];
  }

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

function formatCandidate(candidate: Candidate): string {
  const scope = candidate.kind === 'component' ? 'component' : 'support';
  const refs =
    candidate.incoming.length > 0
      ? ` (${candidate.incoming.length} dead ref${candidate.incoming.length === 1 ? '' : 's'})`
      : '';
  return `- ${formatRelative(candidate.file)} [${scope}]${refs}`;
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

const entrypoints = DEFAULT_ENTRYPOINTS.map((entrypoint) =>
  normalize(join(repoRoot, entrypoint))
)
  .filter((entrypoint) => existsSync(entrypoint))
  .filter((entrypoint) => graph.has(entrypoint));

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

const componentFiles = codeFiles.filter((filePath) =>
  normalize(filePath).startsWith(normalize(`${componentsRoot}\\`))
);

const candidates = componentFiles
  .map<Candidate>((filePath) => {
    const incoming = (reverseGraph.get(filePath) ?? []).filter(
      (importer) => !reachable.has(importer)
    );

    return {
      file: filePath,
      kind: isComponentCandidate(filePath),
      incoming: incoming.sort(),
      reachable: reachable.has(filePath)
    };
  })
  .filter((candidate) => !candidate.reachable)
  .filter(
    (candidate) => options.includeSupport || candidate.kind === 'component'
  )
  .sort((left, right) => left.file.localeCompare(right.file));

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        entrypoints: entrypoints.map(formatRelative),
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
  const byKind = {
    component: candidates.filter((candidate) => candidate.kind === 'component'),
    support: candidates.filter((candidate) => candidate.kind === 'support')
  } as const;

  console.log(`Entrypoints: ${entrypoints.map(formatRelative).join(', ')}`);
  console.log(
    `Unused component files: ${byKind.component.length}${
      options.includeSupport
        ? ` | unused support files: ${byKind.support.length}`
        : ''
    }`
  );
  console.log();

  if (byKind.component.length === 0) {
    console.log('No unreachable component files found under src/components.');
  } else {
    console.log('Unreachable component files under src/components:');
    for (const candidate of byKind.component) {
      console.log(formatCandidate(candidate));
    }
  }

  if (options.includeSupport && byKind.support.length > 0) {
    console.log();
    console.log('Unreachable support files under src/components:');
    for (const candidate of byKind.support) {
      console.log(formatCandidate(candidate));
    }
  }
}
