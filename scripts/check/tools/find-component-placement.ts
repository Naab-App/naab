import { existsSync, readFileSync, readdirSync } from 'node:fs';
import {
  dirname,
  extname,
  join,
  normalize,
  relative,
  resolve
} from 'node:path';

const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'] as const;
const COMPONENT_EXTENSIONS = ['.tsx', '.jsx'] as const;
const IGNORED_PATH_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/routeTree.gen.',
  '/@types/generated/'
] as const;
const ROOT_ROUTE_RELATIVE_PATH = 'src/routes/__root.tsx';

type ComponentBucket = 'pages' | 'common';
type PlacementRule = 'pages-used-multi-route' | 'common-used-single-route';

export interface AnalyzeComponentPlacementOptions {
  repoRoot?: string;
}

export interface ComponentPlacementComponent {
  file: string;
  bucket: ComponentBucket;
  routePaths: string[];
  routeCount: number;
}

export interface ComponentPlacementViolation {
  rule: PlacementRule;
  file: string;
  bucket: ComponentBucket;
  routePaths: string[];
  routeCount: number;
}

export interface ComponentPlacementReport {
  repoRoot: string;
  leafRoutes: string[];
  components: ComponentPlacementComponent[];
  violations: ComponentPlacementViolation[];
}

interface RouteEntry {
  file: string;
  routePath: string;
  importsPageModule: boolean;
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function shouldIgnorePath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;

  return IGNORED_PATH_SEGMENTS.some((segment) => normalized.includes(segment));
}

function listSourceFiles(rootDir: string): string[] {
  const files: string[] = [];

  function walk(dirPath: string) {
    for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
      const entryPath = join(dirPath, entry.name);
      const normalizedPath = normalize(entryPath);

      if (shouldIgnorePath(normalizedPath)) {
        continue;
      }

      if (entry.isDirectory()) {
        walk(normalizedPath);
        continue;
      }

      const extension = extname(entry.name) as (typeof CODE_EXTENSIONS)[number];

      if (CODE_EXTENSIONS.includes(extension)) {
        files.push(normalizedPath);
      }
    }
  }

  walk(rootDir);

  return files.sort();
}

function resolveFromBase(
  basePath: string,
  codeFiles: Set<string>,
  repoRoot: string
): string | null {
  const candidates = [
    basePath,
    ...CODE_EXTENSIONS.map((extension) => `${basePath}${extension}`),
    ...CODE_EXTENSIONS.map((extension) => join(basePath, `index${extension}`))
  ];

  for (const candidate of candidates) {
    const normalized = normalize(candidate);

    if (shouldIgnorePath(relative(repoRoot, normalized))) {
      continue;
    }

    if (codeFiles.has(normalized)) {
      return normalized;
    }
  }

  return null;
}

function resolveImportPath(
  specifier: string,
  importer: string,
  codeFiles: Set<string>,
  srcRoot: string,
  repoRoot: string
): string | null {
  if (specifier === 'sonner') {
    return resolveFromBase(
      join(srcRoot, 'components', 'ui', 'sonner'),
      codeFiles,
      repoRoot
    );
  }

  if (specifier.startsWith('@/')) {
    return resolveFromBase(
      join(srcRoot, specifier.slice(2)),
      codeFiles,
      repoRoot
    );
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
      codeFiles,
      repoRoot
    );
  }

  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    return resolveFromBase(
      resolve(dirname(importer), specifier),
      codeFiles,
      repoRoot
    );
  }

  return null;
}

function collectDependencies(
  filePath: string,
  codeFiles: Set<string>,
  srcRoot: string,
  repoRoot: string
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
      const resolved = resolveImportPath(
        match[1],
        filePath,
        codeFiles,
        srcRoot,
        repoRoot
      );

      if (resolved) {
        dependencies.add(resolved);
      }
    }
  }

  return [...dependencies];
}

function extractRoutePath(content: string): string | null {
  const routeMatch = content.match(/createFileRoute\(\s*['"]([^'"]+)['"]\s*\)/);

  return routeMatch?.[1] ?? null;
}

function normalizeRoutePathForPrefix(routePath: string): string {
  if (routePath !== '/' && routePath.endsWith('/')) {
    return routePath.slice(0, -1);
  }

  return routePath;
}

function isAncestorRoutePath(ancestorRoutePath: string, leafRoutePath: string) {
  const normalizedAncestor = normalizeRoutePathForPrefix(ancestorRoutePath);
  const normalizedLeaf = normalizeRoutePathForPrefix(leafRoutePath);

  if (normalizedAncestor === '/') {
    return true;
  }

  if (normalizedAncestor === normalizedLeaf) {
    return true;
  }

  return normalizedLeaf.startsWith(`${normalizedAncestor}/`);
}

function collectReachableFiles(
  seedFiles: string[],
  dependencyGraph: Map<string, string[]>
): Set<string> {
  const reachable = new Set<string>();
  const stack = [...seedFiles];

  while (stack.length > 0) {
    const current = stack.pop();

    if (!current || reachable.has(current)) {
      continue;
    }

    reachable.add(current);

    for (const dependency of dependencyGraph.get(current) ?? []) {
      if (!reachable.has(dependency)) {
        stack.push(dependency);
      }
    }
  }

  return reachable;
}

function getComponentBucket(
  repoRoot: string,
  filePath: string
): ComponentBucket | null {
  const relativePath = toPosix(relative(repoRoot, filePath));

  if (relativePath.startsWith('src/components/pages/')) {
    return 'pages';
  }

  if (relativePath.startsWith('src/components/common/')) {
    return 'common';
  }

  return null;
}

function buildViolations(
  components: ComponentPlacementComponent[]
): ComponentPlacementViolation[] {
  return components.flatMap((component) => {
    if (component.bucket === 'pages' && component.routeCount > 1) {
      return [
        {
          rule: 'pages-used-multi-route' as const,
          file: component.file,
          bucket: component.bucket,
          routePaths: component.routePaths,
          routeCount: component.routeCount
        }
      ];
    }

    if (component.bucket === 'common' && component.routeCount === 1) {
      return [
        {
          rule: 'common-used-single-route' as const,
          file: component.file,
          bucket: component.bucket,
          routePaths: component.routePaths,
          routeCount: component.routeCount
        }
      ];
    }

    return [];
  });
}

export function analyzeComponentPlacement(
  options: AnalyzeComponentPlacementOptions = {}
): ComponentPlacementReport {
  const repoRoot = resolve(options.repoRoot ?? '.');
  const srcRoot = join(repoRoot, 'src');

  if (!existsSync(srcRoot)) {
    throw new Error(`Missing src directory under ${repoRoot}`);
  }

  const codeFiles = listSourceFiles(srcRoot);
  const codeFileSet = new Set(codeFiles);
  const dependencyGraph = new Map<string, string[]>();

  for (const filePath of codeFiles) {
    dependencyGraph.set(
      filePath,
      collectDependencies(filePath, codeFileSet, srcRoot, repoRoot)
    );
  }

  const routeFiles = codeFiles.filter((filePath) =>
    toPosix(relative(srcRoot, filePath)).startsWith('routes/')
  );

  const routes: RouteEntry[] = routeFiles
    .map((filePath) => {
      const content = readFileSync(filePath, 'utf8');
      const routePath = extractRoutePath(content);

      if (!routePath) {
        return null;
      }

      return {
        file: filePath,
        routePath,
        importsPageModule: content.includes('@/pages/')
      } satisfies RouteEntry;
    })
    .filter((route): route is RouteEntry => route !== null)
    .sort((left, right) => left.routePath.localeCompare(right.routePath));

  const rootRouteFile = normalize(join(repoRoot, ROOT_ROUTE_RELATIVE_PATH));
  const leafRoutes = routes.filter((route) => route.importsPageModule);

  const componentFiles = codeFiles.filter((filePath) => {
    const extension = extname(
      filePath
    ) as (typeof COMPONENT_EXTENSIONS)[number];

    return (
      COMPONENT_EXTENSIONS.includes(extension) &&
      getComponentBucket(repoRoot, filePath) !== null
    );
  });

  const componentRouteMap = new Map<string, Set<string>>();

  for (const componentFile of componentFiles) {
    componentRouteMap.set(componentFile, new Set<string>());
  }

  for (const leafRoute of leafRoutes) {
    const seedFiles = routes
      .filter((route) =>
        isAncestorRoutePath(route.routePath, leafRoute.routePath)
      )
      .map((route) => route.file);

    if (existsSync(rootRouteFile)) {
      seedFiles.push(rootRouteFile);
    }

    const reachableFiles = collectReachableFiles(seedFiles, dependencyGraph);

    for (const componentFile of componentFiles) {
      if (reachableFiles.has(componentFile)) {
        componentRouteMap.get(componentFile)?.add(leafRoute.routePath);
      }
    }
  }

  const components = componentFiles
    .map<ComponentPlacementComponent>((filePath) => {
      const routePaths = [...(componentRouteMap.get(filePath) ?? [])].sort();
      const bucket = getComponentBucket(repoRoot, filePath);

      if (!bucket) {
        throw new Error(`Unsupported component bucket for ${filePath}`);
      }

      return {
        file: toPosix(relative(repoRoot, filePath)),
        bucket,
        routePaths,
        routeCount: routePaths.length
      };
    })
    .filter((component) => component.routeCount > 0)
    .sort((left, right) => left.file.localeCompare(right.file));

  return {
    repoRoot: toPosix(repoRoot),
    leafRoutes: leafRoutes.map((route) => route.routePath).sort(),
    components,
    violations: buildViolations(components)
  };
}

function printHumanReport(report: ComponentPlacementReport) {
  console.warn(`Leaf routes: ${report.leafRoutes.length}`);
  console.warn(`Reachable components: ${report.components.length}`);
  console.warn(`Placement violations: ${report.violations.length}`);

  if (report.violations.length === 0) {
    console.warn();
    console.warn('No component placement violations found.');

    return;
  }

  console.warn();

  for (const violation of report.violations) {
    console.warn(
      `- ${violation.rule}: ${violation.file} (${violation.routeCount} routes)`
    );
  }
}

if (import.meta.main) {
  const json = process.argv.includes('--json');
  const report = analyzeComponentPlacement();

  if (json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    printHumanReport(report);
  }
}
