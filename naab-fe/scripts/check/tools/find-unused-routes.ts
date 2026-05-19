import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, relative, resolve } from 'node:path';

const repoRoot = resolve('.');
const routesRoot = join(repoRoot, 'src', 'routes');
const routeTreePath = join(repoRoot, 'src', 'routeTree.gen.ts');

const ROUTE_EXTENSIONS = ['.ts', '.tsx'] as const;
const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/build/',
  '/.cache/',
  '/.turbo/'
] as const;
const EXCLUDED_ROUTE_FILES = new Set(['src/routes/__root.tsx']);

interface CliOptions {
  json: boolean;
  verbose: boolean;
}

interface UnusedRoute {
  file: string;
  routeId?: string;
}

interface RouteTreeParse {
  referencedFiles: Set<string>;
  routeIdByFile: Map<string, string>;
}

function parseCliArgs(argv: string[]): CliOptions {
  return {
    json: argv.includes('--json'),
    verbose: argv.includes('--verbose')
  };
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;

  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

function normalizeRouteImportPath(importPath: string): string {
  const withoutExtension = importPath.replace(/\.(tsx?|jsx?)$/, '');
  const absolutePath = normalize(join(routesRoot, withoutExtension));

  for (const extension of ROUTE_EXTENSIONS) {
    const candidate = `${absolutePath}${extension}`;
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return `${absolutePath}.tsx`;
}

async function listRouteFiles(): Promise<string[]> {
  const files: string[] = [];

  for (const extension of ROUTE_EXTENSIONS) {
    const glob = new Bun.Glob(`src/routes/**/*${extension}`);

    for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
      const fullPath = normalize(join(repoRoot, file));
      if (!isIgnoredPath(fullPath) && existsSync(fullPath)) {
        files.push(fullPath);
      }
    }
  }

  return [...new Set(files)].sort();
}

function resolveImportName(typeName: string): string | null {
  if (typeName === 'rootRouteImport') {
    return 'rootRouteImport';
  }

  if (typeName.endsWith('WithChildren')) {
    return resolveImportName(typeName.slice(0, -'WithChildren'.length));
  }

  if (typeName.endsWith('Route')) {
    return `${typeName}Import`;
  }

  return null;
}

function parseRouteTree(content: string): RouteTreeParse {
  const referencedFiles = new Set<string>();
  const importNameToFile = new Map<string, string>();
  const routeIdByFile = new Map<string, string>();

  const importRegex =
    /import\s+\{\s*Route\s+as\s+(\w+)\s*\}\s+from\s+['"]\.\/routes\/([^'"]+)['"]/g;

  for (const match of content.matchAll(importRegex)) {
    const importName = match[1];
    const routeImportPath = match[2];
    const filePath = normalizeRouteImportPath(routeImportPath);

    importNameToFile.set(importName, filePath);
    referencedFiles.add(filePath);
  }

  const routeIdRegex =
    /^\s+'([^']+)':\s+typeof\s+(\w+)(?:WithChildren)?,?\s*$/gm;

  for (const match of content.matchAll(routeIdRegex)) {
    const routeId = match[1];
    const importName = resolveImportName(match[2]);

    if (!importName) {
      continue;
    }

    const filePath = importNameToFile.get(importName);

    if (filePath) {
      routeIdByFile.set(filePath, routeId);
    }
  }

  const updateRegex =
    /const\s+(\w+)\s*=\s+(\w+Import)\.update\(\{[\s\S]*?\bid:\s*'([^']+)'/g;

  for (const match of content.matchAll(updateRegex)) {
    const importName = match[2];
    const routeId = match[3];
    const filePath = importNameToFile.get(importName);

    if (filePath && !routeIdByFile.has(filePath)) {
      routeIdByFile.set(filePath, routeId);
    }
  }

  return { referencedFiles, routeIdByFile };
}

function formatUnusedRoute(
  filePath: string,
  routeIdByFile: Map<string, string>
): UnusedRoute {
  const routeId = routeIdByFile.get(filePath);

  return routeId ? { file: formatRelative(filePath), routeId } : { file: formatRelative(filePath) };
}

const options = parseCliArgs(process.argv.slice(2));

if (!existsSync(routeTreePath)) {
  console.error(`Missing generated route tree: ${formatRelative(routeTreePath)}`);
  process.exit(1);
}

const routeTreeContent = readFileSync(routeTreePath, 'utf8');
const { referencedFiles, routeIdByFile } = parseRouteTree(routeTreeContent);

const routeFiles = (await listRouteFiles()).filter(
  (filePath) => !EXCLUDED_ROUTE_FILES.has(formatRelative(filePath))
);

const unused = routeFiles
  .filter((filePath) => !referencedFiles.has(filePath))
  .map((filePath) => formatUnusedRoute(filePath, routeIdByFile))
  .sort((left, right) => left.file.localeCompare(right.file));

if (options.json) {
  console.log(
    JSON.stringify(
      {
        routeTreeFile: formatRelative(routeTreePath),
        totalFiles: routeFiles.length,
        referencedCount: routeFiles.length - unused.length,
        unusedCount: unused.length,
        unused
      },
      null,
      2
    )
  );
} else {
  console.log(
    `Route tree: ${formatRelative(routeTreePath)} | route files scanned: ${routeFiles.length}`
  );
  console.log(
    `Referenced in route tree: ${routeFiles.length - unused.length} | unused route files: ${unused.length}`
  );

  console.log();

  if (unused.length === 0) {
    console.log('No unused route files found under src/routes.');
  } else {
    console.log('Unused route files (not referenced in routeTree.gen.ts):');
    for (const item of unused) {
      const routeIdSuffix = item.routeId ? ` [${item.routeId}]` : '';
      console.log(`- ${item.file}${routeIdSuffix}`);
    }
  }

  if (options.verbose && referencedFiles.size > 0) {
    console.log();
    console.log('Referenced route files:');
    for (const filePath of [...referencedFiles]
      .filter((file) => !EXCLUDED_ROUTE_FILES.has(formatRelative(file)))
      .sort((left, right) =>
        formatRelative(left).localeCompare(formatRelative(right))
      )) {
      const routeId = routeIdByFile.get(filePath);
      const routeIdSuffix = routeId ? ` [${routeId}]` : '';
      console.log(`- ${formatRelative(filePath)}${routeIdSuffix}`);
    }
  }
}

process.exit(unused.length > 0 ? 1 : 0);
