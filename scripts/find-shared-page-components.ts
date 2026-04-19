import { readFileSync } from 'node:fs';
import { dirname, extname, join, normalize, relative, resolve } from 'node:path';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const componentsRoot = join(srcRoot, 'components');
const commonComponentsRoot = join(componentsRoot, 'common');
const pageComponentsRoot = join(componentsRoot, 'pages');
const pagesRoot = join(srcRoot, 'pages');
const routesRoot = join(srcRoot, 'routes');
const routeTreeFile = join(srcRoot, 'routeTree.gen.ts');

const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'] as const;
const COMPONENT_EXTENSIONS = ['.tsx', '.jsx'] as const;
const IGNORED_SEGMENTS = ['/node_modules/', '/dist/', '/.git/'] as const;

interface CliOptions {
  json: boolean;
}

interface SharedComponent {
  file: string;
  pages: string[];
}

function parseCliArgs(argv: string[]): CliOptions {
  return {
    json: argv.includes('--json')
  };
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

function listFiles(pattern: string): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob(pattern);

  return (async () => {
    for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
      if (!isIgnoredPath(file)) {
        files.push(normalize(join(repoRoot, file)));
      }
    }

    return files.sort();
  })();
}

function isCodeFile(filePath: string): boolean {
  return CODE_EXTENSIONS.includes(extname(filePath) as (typeof CODE_EXTENSIONS)[number]);
}

function isComponentFile(filePath: string): boolean {
  return COMPONENT_EXTENSIONS.includes(
    extname(filePath) as (typeof COMPONENT_EXTENSIONS)[number]
  );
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

function resolveFromBase(basePath: string, codeFiles: Set<string>): string | null {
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

function collectDependencies(filePath: string, codeFiles: Set<string>): string[] {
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

function isWithin(filePath: string, rootPath: string): boolean {
  return normalize(filePath).startsWith(normalize(`${rootPath}\\`));
}

function isPageRoot(filePath: string): boolean {
  if (!isWithin(filePath, pagesRoot) || !isComponentFile(filePath)) {
    return false;
  }

  return !toPosix(relative(pagesRoot, filePath)).includes('/components/');
}

function isPageScopedComponent(filePath: string): boolean {
  if (!isComponentFile(filePath) || isWithin(filePath, commonComponentsRoot)) {
    return false;
  }

  if (isWithin(filePath, pageComponentsRoot)) {
    return true;
  }

  if (!isWithin(filePath, pagesRoot)) {
    return false;
  }

  return toPosix(relative(pagesRoot, filePath)).includes('/components/');
}

function describePage(filePath: string): string {
  const relativePath = toPosix(relative(pagesRoot, filePath));
  return relativePath.replace(/\.[^.]+$/, '');
}

function walkDependencies(
  entrypoint: string,
  graph: Map<string, string[]>,
  pageRoots: Set<string>,
  onVisit: (filePath: string) => void
): void {
  const stack = [entrypoint];
  const seen = new Set<string>();

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || seen.has(current)) {
      continue;
    }

    seen.add(current);
    onVisit(current);

    const shouldStopTraversal =
      (current !== entrypoint && pageRoots.has(current)) ||
      isWithin(current, routesRoot) ||
      current === routeTreeFile;

    if (shouldStopTraversal) {
      continue;
    }

    for (const dependency of graph.get(current) ?? []) {
      if (!seen.has(dependency)) {
        stack.push(dependency);
      }
    }
  }
}

const options = parseCliArgs(process.argv.slice(2));

const allRepoFiles = await listFiles('**/*');
const codeFiles = allRepoFiles.filter(isCodeFile);
const codeFileSet = new Set(codeFiles);

const graph = new Map<string, string[]>();

for (const filePath of codeFiles) {
  graph.set(filePath, collectDependencies(filePath, codeFileSet));
}

const pageRoots = codeFiles.filter(isPageRoot).sort();
const pageRootSet = new Set(pageRoots);
const candidateComponents = codeFiles.filter(isPageScopedComponent).sort();
const componentPageUsage = new Map<string, Set<string>>();

for (const componentFile of candidateComponents) {
  componentPageUsage.set(componentFile, new Set<string>());
}

for (const pageRoot of pageRoots) {
  const pageName = describePage(pageRoot);

  walkDependencies(pageRoot, graph, pageRootSet, (filePath) => {
    if (componentPageUsage.has(filePath)) {
      componentPageUsage.get(filePath)?.add(pageName);
    }
  });
}

const sharedComponents = [...componentPageUsage.entries()]
  .map<SharedComponent>(([file, pages]) => ({
    file,
    pages: [...pages].sort()
  }))
  .filter((entry) => entry.pages.length > 1)
  .sort((left, right) => {
    if (right.pages.length !== left.pages.length) {
      return right.pages.length - left.pages.length;
    }

    return left.file.localeCompare(right.file);
  });

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        pageRoots: pageRoots.map(describePage),
        sharedPageComponentsOutsideCommon: sharedComponents.map((entry) => ({
          file: formatRelative(entry.file),
          pageCount: entry.pages.length,
          pages: entry.pages
        }))
      },
      null,
      2
    )
  );
} else {
  console.log(`Page roots scanned: ${pageRoots.length}`);
  console.log(
    `Page-scoped component files scanned outside src/components/common: ${candidateComponents.length}`
  );
  console.log(
    `Shared page-scoped components outside src/components/common: ${sharedComponents.length}`
  );
  console.log();

  if (sharedComponents.length === 0) {
    console.log(
      'No page-scoped component files outside src/components/common are shared across multiple pages.'
    );
  } else {
    console.log(
      'Page-scoped component files outside src/components/common that are used by multiple pages:'
    );

    for (const entry of sharedComponents) {
      console.log(
        `- ${formatRelative(entry.file)} [${entry.pages.length} pages] <- ${entry.pages.join(', ')}`
      );
    }
  }
}
