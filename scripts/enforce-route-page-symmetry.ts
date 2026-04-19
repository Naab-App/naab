import { existsSync, readFileSync } from 'node:fs';
import {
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
const routesRoot = join(srcRoot, 'routes');
const pagesRoot = join(srcRoot, 'pages');
const componentsPagesRoot = join(srcRoot, 'components', 'pages');

const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'] as const;
const DEFAULT_ENTRYPOINTS = ['src/main.tsx', 'server.ts'] as const;
const IGNORED_SEGMENTS = ['/node_modules/', '/dist/', '/.git/'] as const;
const ROUTE_TREE_GEN = normalize(join(srcRoot, 'routeTree.gen.ts'));
const LAYOUT_GROUPS = new Set(['_app', '_auth']);

interface CliOptions {
  json: boolean;
  verbose: boolean;
}

interface RouteInfo {
  filePath: string;
  routeId: string | null;
  hasComponent: boolean;
  hasRedirect: boolean;
  hasBeforeLoad: boolean;
  hasOutlet: boolean;
  isLayout: boolean;
  pageSpecifiers: string[];
  resolvedPagePaths: string[];
  unresolvedPageSpecifiers: string[];
  componentTokens: string[];
}

interface PageModuleInfo {
  filePath: string;
  importPath: string;
  referencingRoutes: string[];
  reachable: boolean;
}

interface PageComponentFolderInfo {
  folderPath: string;
  group: string;
  page: string | null;
  filesUnderFolder: string[];
  reachable: boolean;
  expectedPageImportPath: string;
  expectedPageExists: boolean;
  expectedRouteFilePath: string | null;
  expectedRouteExists: boolean;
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

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

function startsWithDir(filePath: string, dir: string): boolean {
  const norm = normalize(filePath);
  const dirSep = normalize(dir) + sep;
  return norm === normalize(dir) || norm.startsWith(dirSep);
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
    if (!isIgnoredPath(file)) {
      files.push(normalize(join(repoRoot, file)));
    }
  }

  return files.sort();
}

function resolveFromBase(
  basePath: string,
  codeFiles: Set<string>
): string | null {
  const candidates = [
    basePath,
    ...CODE_EXTENSIONS.flatMap((extension) => [
      `${basePath}${extension}`,
      join(basePath, `index${extension}`)
    ])
  ];

  for (const candidate of candidates) {
    const normalized = normalize(candidate);
    if (codeFiles.has(normalized)) {
      return normalized;
    }
  }

  return null;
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

function collectStaticImportSpecifiers(content: string): string[] {
  const specifiers = new Set<string>();
  const patterns = [
    /(?:import|export)\s+(?:[^'"`;]+?\s+from\s+)?['"]([^'"]+)['"]/g,
    /import\(\s*['"]([^'"]+)['"]\s*\)/g
  ];

  for (const pattern of patterns) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null = null;

    while ((match = pattern.exec(content))) {
      specifiers.add(match[1]);
    }
  }

  return [...specifiers];
}

function parseRoute(filePath: string, codeFiles: Set<string>): RouteInfo {
  const content = readFileSync(filePath, 'utf8');

  const idMatch = content.match(
    /createFileRoute\(\s*['"]([^'"]+)['"]\s*\)/
  );
  const routeId = idMatch?.[1] ?? null;

  const pageSpecifiers = new Set<string>();

  const lazyComponentRegex =
    /lazyRouteComponent\s*\(\s*\(\s*\)\s*=>\s*import\(\s*['"]([^'"]+)['"]\s*\)\s*(?:,\s*['"][^'"]+['"]\s*)?\)/g;
  let match: RegExpExecArray | null = null;
  while ((match = lazyComponentRegex.exec(content))) {
    pageSpecifiers.add(match[1]);
  }

  const dynamicPageRegex = /import\(\s*['"](@\/pages\/[^'"]+)['"]\s*\)/g;
  while ((match = dynamicPageRegex.exec(content))) {
    pageSpecifiers.add(match[1]);
  }

  const staticPageRegex = /from\s+['"](@\/pages\/[^'"]+)['"]/g;
  while ((match = staticPageRegex.exec(content))) {
    pageSpecifiers.add(match[1]);
  }

  const resolvedPagePaths: string[] = [];
  const unresolvedPageSpecifiers: string[] = [];
  for (const specifier of pageSpecifiers) {
    const resolved = resolveImportPath(specifier, filePath, codeFiles);
    if (resolved) {
      resolvedPagePaths.push(resolved);
    } else {
      unresolvedPageSpecifiers.push(specifier);
    }
  }

  const hasComponent = /\bcomponent\s*:/.test(content);
  const hasRedirect = /\bredirect\s*\(/.test(content);
  const hasBeforeLoad = /\bbeforeLoad\s*[:(]/.test(content);
  const hasOutlet = /\bOutlet\b/.test(content);

  const componentTokens = new Set<string>();
  const componentNameRegex = /component\s*:\s*([A-Za-z_$][\w$]*)/g;
  while ((match = componentNameRegex.exec(content))) {
    if (match[1] !== 'lazyRouteComponent') {
      componentTokens.add(match[1]);
    }
  }

  const isLayout =
    routeId === '/_app' ||
    routeId === '/_auth' ||
    routeId === null ||
    hasOutlet;

  return {
    filePath,
    routeId,
    hasComponent,
    hasRedirect,
    hasBeforeLoad,
    hasOutlet,
    isLayout,
    pageSpecifiers: [...pageSpecifiers].sort(),
    resolvedPagePaths: [...new Set(resolvedPagePaths)].sort(),
    unresolvedPageSpecifiers: unresolvedPageSpecifiers.sort(),
    componentTokens: [...componentTokens].sort()
  };
}

function isPageModuleEntry(filePath: string): boolean {
  const rel = toPosix(relative(pagesRoot, filePath));
  if (rel.startsWith('..')) return false;
  const segments = rel.split('/');

  if (segments.length === 2 && segments[1].endsWith('.tsx')) return true;
  if (
    segments.length === 3 &&
    (segments[2] === 'index.ts' || segments[2] === 'index.tsx')
  ) {
    return true;
  }

  return false;
}

function pageImportPathFor(filePath: string): string {
  const rel = toPosix(relative(pagesRoot, filePath));
  const segments = rel.split('/');

  if (segments.length === 2) {
    const name = segments[1].replace(/\.(tsx|ts|jsx|js)$/, '');
    return `@/pages/${segments[0]}/${name}`;
  }

  if (
    segments.length === 3 &&
    (segments[2] === 'index.ts' || segments[2] === 'index.tsx')
  ) {
    return `@/pages/${segments[0]}/${segments[1]}`;
  }

  return `@/pages/${rel.replace(/\.(tsx|ts|jsx|js)$/, '')}`;
}

function discoverPageComponentFolders(
  codeFiles: string[],
  reachable: Set<string>,
  pageModulePathByImport: Map<string, string>,
  routeFiles: Set<string>
): PageComponentFolderInfo[] {
  const folders: PageComponentFolderInfo[] = [];
  const groupChildren = new Map<string, Set<string>>();
  const groupHasDirectFiles = new Map<string, boolean>();

  for (const file of codeFiles) {
    if (!startsWithDir(file, componentsPagesRoot)) continue;
    const rel = toPosix(relative(componentsPagesRoot, file));
    if (rel.startsWith('..')) continue;
    const parts = rel.split('/');
    if (parts.length < 2) continue;

    const group = parts[0];
    const directlyInGroup = parts.length === 2;

    if (directlyInGroup) {
      groupHasDirectFiles.set(group, true);
      continue;
    }

    const set = groupChildren.get(group) ?? new Set<string>();
    set.add(parts[1]);
    groupChildren.set(group, set);
  }

  const records: { group: string; page: string | null; folderPath: string }[] =
    [];

  for (const group of new Set([
    ...groupChildren.keys(),
    ...groupHasDirectFiles.keys()
  ])) {
    if (LAYOUT_GROUPS.has(group)) {
      const subdirs = groupChildren.get(group) ?? new Set<string>();
      for (const sub of subdirs) {
        records.push({
          group,
          page: sub,
          folderPath: normalize(join(componentsPagesRoot, group, sub))
        });
      }
    } else {
      if (groupHasDirectFiles.get(group) === true) {
        records.push({
          group,
          page: null,
          folderPath: normalize(join(componentsPagesRoot, group))
        });
      }
      const subdirs = groupChildren.get(group) ?? new Set<string>();
      for (const sub of subdirs) {
        records.push({
          group,
          page: sub,
          folderPath: normalize(join(componentsPagesRoot, group, sub))
        });
      }
    }
  }

  for (const record of records) {
    const filesUnderFolder = codeFiles.filter((file) =>
      startsWithDir(file, record.folderPath)
    );
    const reachableFolder = filesUnderFolder.some((file) =>
      reachable.has(file)
    );

    const pageNameForLookup = record.page ?? record.group;
    const expectedPageImportPath = LAYOUT_GROUPS.has(record.group)
      ? `@/pages/${record.group}/${pageNameForLookup}`
      : `@/pages/${record.group}${record.page ? `/${record.page}` : ''}`;

    const expectedPageExists = pageModulePathByImport.has(
      expectedPageImportPath
    );

    const routeRelPathBase = LAYOUT_GROUPS.has(record.group)
      ? join(routesRoot, record.group, pageNameForLookup)
      : join(routesRoot, pageNameForLookup);
    const candidateRouteFiles = [
      `${routeRelPathBase}.tsx`,
      `${routeRelPathBase}.ts`
    ].map(normalize);
    const expectedRouteFilePath =
      candidateRouteFiles.find((c) => routeFiles.has(c)) ?? null;

    folders.push({
      folderPath: record.folderPath,
      group: record.group,
      page: record.page,
      filesUnderFolder,
      reachable: reachableFolder,
      expectedPageImportPath,
      expectedPageExists,
      expectedRouteFilePath,
      expectedRouteExists: expectedRouteFilePath !== null
    });
  }

  folders.sort((left, right) => left.folderPath.localeCompare(right.folderPath));
  return folders;
}

function formatRel(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

const options = parseCliArgs(process.argv.slice(2));

const allRepoFiles = await listFiles('**/*');
const codeFiles = allRepoFiles
  .filter(isCodeFile)
  .filter((file) => startsWithDir(file, srcRoot));
const codeFileSet = new Set(codeFiles);

const graph = new Map<string, string[]>();
const reverseGraph = new Map<string, string[]>();

for (const filePath of codeFiles) {
  const content = readFileSync(filePath, 'utf8');
  const specifiers = collectStaticImportSpecifiers(content);
  const dependencies = new Set<string>();

  for (const specifier of specifiers) {
    const resolved = resolveImportPath(specifier, filePath, codeFileSet);
    if (resolved) dependencies.add(resolved);
  }

  graph.set(filePath, [...dependencies]);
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
  if (!current || reachable.has(current)) continue;
  reachable.add(current);

  for (const dependency of graph.get(current) ?? []) {
    if (!reachable.has(dependency)) stack.push(dependency);
  }
}

const routeFilePaths = codeFiles.filter(
  (file) => startsWithDir(file, routesRoot) && file !== ROUTE_TREE_GEN
);
const routeFileSet = new Set(routeFilePaths);
const routes = routeFilePaths
  .map((file) => parseRoute(file, codeFileSet))
  .sort((left, right) => left.filePath.localeCompare(right.filePath));

const pageFiles = codeFiles.filter((file) => startsWithDir(file, pagesRoot));
const pageModuleFiles = pageFiles.filter(isPageModuleEntry);

const pageModulePathByImport = new Map<string, string>();
const pageModuleByPath = new Map<string, PageModuleInfo>();
for (const filePath of pageModuleFiles) {
  const importPath = pageImportPathFor(filePath);
  pageModulePathByImport.set(importPath, filePath);
  pageModuleByPath.set(filePath, {
    filePath,
    importPath,
    referencingRoutes: [],
    reachable: reachable.has(filePath)
  });
}

for (const route of routes) {
  for (const resolvedPage of route.resolvedPagePaths) {
    const pageModule = pageModuleByPath.get(resolvedPage);
    if (pageModule) {
      pageModule.referencingRoutes.push(route.filePath);
    }
  }
}

const pageComponentFolders = discoverPageComponentFolders(
  codeFiles,
  reachable,
  pageModulePathByImport,
  routeFileSet
);

const routesWithBrokenPage = routes.filter(
  (route) => route.unresolvedPageSpecifiers.length > 0
);

const orphanPages = [...pageModuleByPath.values()]
  .filter((page) => page.referencingRoutes.length === 0)
  .sort((left, right) => left.filePath.localeCompare(right.filePath));

const redirectOnlyRoutes = routes.filter(
  (route) => route.hasRedirect && !route.hasComponent && !route.isLayout
);

const inertRoutes = routes.filter(
  (route) =>
    !route.hasComponent &&
    !route.hasRedirect &&
    !route.isLayout &&
    !route.hasBeforeLoad
);

const deadPageComponentFolders = pageComponentFolders.filter(
  (folder) => !folder.reachable
);

if (options.json) {
  const output = {
    repoRoot: toPosix(repoRoot),
    entrypoints: entrypoints.map(formatRel),
    summary: {
      routesScanned: routes.length,
      pageModulesScanned: pageModuleFiles.length,
      pageComponentFoldersScanned: pageComponentFolders.length
    },
    routesWithBrokenPage: routesWithBrokenPage.map((route) => ({
      file: formatRel(route.filePath),
      routeId: route.routeId,
      missingSpecifiers: route.unresolvedPageSpecifiers
    })),
    orphanPages: orphanPages.map((page) => ({
      file: formatRel(page.filePath),
      importPath: page.importPath,
      reachableViaOtherCode: page.reachable,
      otherImporters: (reverseGraph.get(page.filePath) ?? [])
        .filter((importer) => !routeFileSet.has(importer))
        .map(formatRel)
        .sort()
    })),
    redirectOnlyRoutes: redirectOnlyRoutes.map((route) => ({
      file: formatRel(route.filePath),
      routeId: route.routeId
    })),
    inertRoutes: inertRoutes.map((route) => ({
      file: formatRel(route.filePath),
      routeId: route.routeId
    })),
    deadPageComponentFolders: deadPageComponentFolders.map((folder) => ({
      folder: formatRel(folder.folderPath),
      group: folder.group,
      page: folder.page,
      expectedPageImportPath: folder.expectedPageImportPath,
      expectedPageExists: folder.expectedPageExists,
      expectedRouteFile: folder.expectedRouteFilePath
        ? formatRel(folder.expectedRouteFilePath)
        : null,
      expectedRouteExists: folder.expectedRouteExists,
      filesUnderFolder: folder.filesUnderFolder.map(formatRel)
    }))
  };

  console.log(JSON.stringify(output, null, 2));
} else {
  function header(title: string): void {
    console.log('');
    console.log(`=== ${title} ===`);
  }

  console.log(
    `Entrypoints: ${entrypoints.map(formatRel).join(', ') || '(none found)'}`
  );
  console.log(`Routes scanned: ${routes.length}`);
  console.log(`Page modules scanned: ${pageModuleFiles.length}`);
  console.log(
    `Page-component folders scanned: ${pageComponentFolders.length}`
  );

  header('Routes referencing missing page modules');
  if (routesWithBrokenPage.length === 0) {
    console.log('  None');
  } else {
    for (const route of routesWithBrokenPage) {
      console.log(
        `- ${formatRel(route.filePath)}  [route ${route.routeId ?? '?'}]`
      );
      for (const missing of route.unresolvedPageSpecifiers) {
        console.log(`    missing: ${missing}`);
      }
    }
  }

  header('Page modules not referenced by any route');
  if (orphanPages.length === 0) {
    console.log('  None');
  } else {
    for (const page of orphanPages) {
      const otherImporters = (reverseGraph.get(page.filePath) ?? []).filter(
        (importer) => !routeFileSet.has(importer)
      );
      const reachableMark = page.reachable
        ? otherImporters.length > 0
          ? ' (still reachable via other code)'
          : ''
        : ' [unreachable]';
      console.log(`- ${formatRel(page.filePath)}${reachableMark}`);
      console.log(`    import path: ${page.importPath}`);
      if (otherImporters.length > 0 && options.verbose) {
        for (const importer of otherImporters.sort()) {
          console.log(`    importer: ${formatRel(importer)}`);
        }
      } else if (otherImporters.length > 0) {
        console.log(
          `    importers: ${otherImporters.length} (use --verbose to list)`
        );
      }
    }
  }

  header('Page-component folders with no reachable code');
  if (deadPageComponentFolders.length === 0) {
    console.log('  None');
  } else {
    for (const folder of deadPageComponentFolders) {
      console.log(`- ${formatRel(folder.folderPath)}/`);
      console.log(
        `    expected page: ${folder.expectedPageImportPath} ${
          folder.expectedPageExists ? '(present)' : '(missing)'
        }`
      );
      console.log(
        `    expected route: ${
          folder.expectedRouteFilePath
            ? formatRel(folder.expectedRouteFilePath)
            : '(missing)'
        }`
      );
      if (options.verbose) {
        for (const file of folder.filesUnderFolder) {
          console.log(`    contains: ${formatRel(file)}`);
        }
      } else {
        console.log(
          `    contains: ${folder.filesUnderFolder.length} file(s) (use --verbose to list)`
        );
      }
    }
  }

  header('Redirect-only routes (no component, only redirect)');
  if (redirectOnlyRoutes.length === 0) {
    console.log('  None');
  } else {
    console.log(
      '  These routes are intentional redirects. Verify their old page/component folders are cleaned up.'
    );
    for (const route of redirectOnlyRoutes) {
      console.log(
        `- ${formatRel(route.filePath)}  [route ${route.routeId ?? '?'}]`
      );
    }
  }

  header('Routes with no component, no redirect, and no beforeLoad');
  if (inertRoutes.length === 0) {
    console.log('  None');
  } else {
    for (const route of inertRoutes) {
      console.log(
        `- ${formatRel(route.filePath)}  [route ${route.routeId ?? '?'}]`
      );
    }
  }
}
