import { existsSync, readFileSync } from 'node:fs';
import {
  dirname,
  extname,
  isAbsolute,
  join,
  normalize,
  relative,
  resolve
} from 'node:path';
import * as ts from 'typescript';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const pagesRoot = join(srcRoot, 'pages');
const routesRoot = join(srcRoot, 'routes');
const mainEntry = join(srcRoot, 'main.tsx');

const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'] as const;
const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/build/',
  '/.cache/',
  '/.turbo/'
] as const;
const SCRIPT_KIND: Partial<Record<string, ts.ScriptKind>> = {
  '.tsx': ts.ScriptKind.TSX,
  '.jsx': ts.ScriptKind.JSX,
  '.js': ts.ScriptKind.JS,
  '.mjs': ts.ScriptKind.JS,
  '.cjs': ts.ScriptKind.JS
};

interface Candidate {
  file: string;
  incoming: string[];
  reachable: boolean;
}

interface DependencyScan {
  dependencies: string[];
  unresolvedDynamicImports: string[];
}

const options = {
  json: process.argv.includes('--json'),
  verbose: process.argv.includes('--verbose')
};

const toPosix = (filePath: string) => filePath.replaceAll('\\', '/');
const formatRelative = (filePath: string) => toPosix(relative(repoRoot, filePath));

const isIgnoredPath = (filePath: string) =>
  IGNORED_SEGMENTS.some((segment) =>
    `/${toPosix(filePath)}/`.includes(segment)
  );

const isCodeFile = (filePath: string) =>
  (CODE_EXTENSIONS as readonly string[]).includes(extname(filePath));

const isInsideDir = (root: string, filePath: string) => {
  const rel = relative(root, filePath);
  return !rel.startsWith('..') && !isAbsolute(rel);
};

async function listFiles(pattern: string): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob(pattern);

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    const fullPath = normalize(join(repoRoot, file));
    if (!isIgnoredPath(fullPath) && existsSync(fullPath)) {
      files.push(fullPath);
    }
  }

  return files.sort();
}

function readTsConfig(): ts.CompilerOptions {
  const tsconfigPath = ts.findConfigFile(repoRoot, ts.sys.fileExists);
  if (!tsconfigPath) {
    return {};
  }

  const config = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
  if (config.error) {
    throw new Error(
      `Failed to read ${tsconfigPath}: ${ts.flattenDiagnosticMessageText(config.error.messageText, '\n')}`
    );
  }

  return ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    dirname(tsconfigPath)
  ).options;
}

function createResolver(
  compilerOptions: ts.CompilerOptions,
  codeFiles: Set<string>
) {
  const cache = ts.createModuleResolutionCache(
    repoRoot,
    (fileName) => fileName,
    compilerOptions
  );

  return (specifier: string, importer: string): string | null => {
    const resolved = ts.resolveModuleName(
      specifier,
      importer,
      compilerOptions,
      ts.sys,
      cache
    ).resolvedModule?.resolvedFileName;

    if (!resolved) {
      return null;
    }

    const resolvedFileName = normalize(resolved);
    return codeFiles.has(resolvedFileName) ? resolvedFileName : null;
  };
}

const getLiteralText = (node: ts.Node): string | null =>
  ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)
    ? node.text
    : null;

function collectGlobSpecifiers(node: ts.Expression): string[] {
  const literal = getLiteralText(node);
  if (literal) {
    return [literal];
  }

  return ts.isArrayLiteralExpression(node)
    ? node.elements
        .map((element) => getLiteralText(element))
        .filter((specifier): specifier is string => !!specifier)
    : [];
}

async function resolveGlobSpecifier(
  specifier: string,
  importer: string,
  codeFiles: Set<string>
): Promise<string[]> {
  const absolutePattern = specifier.startsWith('@/')
    ? join(srcRoot, specifier.slice(2))
    : specifier.startsWith('./') || specifier.startsWith('../')
      ? resolve(dirname(importer), specifier)
      : null;

  if (!absolutePattern) {
    return [];
  }

  const glob = new Bun.Glob(toPosix(relative(repoRoot, absolutePattern)));
  const resolved: string[] = [];

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    const fullPath = normalize(join(repoRoot, file));
    if (codeFiles.has(fullPath)) {
      resolved.push(fullPath);
    }
  }

  return resolved;
}

async function collectDependencies(
  filePath: string,
  codeFiles: Set<string>,
  resolveModule: (specifier: string, importer: string) => string | null
): Promise<DependencyScan> {
  const sourceFile = ts.createSourceFile(
    filePath,
    readFileSync(filePath, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    SCRIPT_KIND[extname(filePath)] ?? ts.ScriptKind.TS
  );
  const dependencies = new Set<string>();
  const globSpecifiers = new Set<string>();
  const unresolvedDynamicImports: string[] = [];

  const addResolvedDependency = (specifier: string) => {
    const resolved = resolveModule(specifier, filePath);
    if (resolved) {
      dependencies.add(resolved);
    }
  };

  const visit = (node: ts.Node): void => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier
    ) {
      const specifier = getLiteralText(node.moduleSpecifier);
      if (specifier) {
        addResolvedDependency(specifier);
      }
    } else if (ts.isImportTypeNode(node)) {
      const argument = node.argument;
      if (ts.isLiteralTypeNode(argument)) {
        const specifier = getLiteralText(argument.literal);
        if (specifier) {
          addResolvedDependency(specifier);
        }
      }
    } else if (ts.isCallExpression(node)) {
      const expressionText = node.expression.getText(sourceFile);
      if (
        (expressionText === 'import.meta.glob' ||
          expressionText === 'import.meta.globEager') &&
        node.arguments[0]
      ) {
        for (const specifier of collectGlobSpecifiers(node.arguments[0])) {
          globSpecifiers.add(specifier);
        }
      } else if (
        node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === 'require' &&
          node.arguments.length > 0)
      ) {
        const specifier = getLiteralText(node.arguments[0]);
        if (specifier) {
          addResolvedDependency(specifier);
        } else {
          unresolvedDynamicImports.push(formatRelative(filePath));
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);

  for (const specifier of globSpecifiers) {
    for (const resolved of await resolveGlobSpecifier(
      specifier,
      filePath,
      codeFiles
    )) {
      dependencies.add(resolved);
    }
  }

  return {
    dependencies: [...dependencies],
    unresolvedDynamicImports
  };
}

function findNearestLiveAncestors(
  candidateFile: string,
  reverseGraph: Map<string, string[]>,
  reachable: Set<string>
): string[] {
  const queue = [...(reverseGraph.get(candidateFile) ?? [])];
  const seen = new Set<string>();
  const liveAncestors = new Set<string>();

  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    if (!current || seen.has(current)) {
      continue;
    }
    seen.add(current);

    if (reachable.has(current)) {
      liveAncestors.add(current);
      continue;
    }

    queue.push(...(reverseGraph.get(current) ?? []));
  }

  return [...liveAncestors].sort();
}

const allRepoFiles = await listFiles('**/*');
const codeFiles = allRepoFiles.filter(isCodeFile);
const codeFileSet = new Set(codeFiles);
const resolveModule = createResolver(readTsConfig(), codeFileSet);

const graph = new Map<string, string[]>();
const reverseGraph = new Map<string, string[]>();
const unresolvedDynamicImporters = new Set<string>();

for (const filePath of codeFiles) {
  const scan = await collectDependencies(filePath, codeFileSet, resolveModule);
  graph.set(filePath, scan.dependencies);

  for (const importer of scan.unresolvedDynamicImports) {
    unresolvedDynamicImporters.add(importer);
  }

  for (const dependency of scan.dependencies) {
    const incoming = reverseGraph.get(dependency);
    if (incoming) {
      incoming.push(filePath);
    } else {
      reverseGraph.set(dependency, [filePath]);
    }
  }
}

const routeFiles = codeFiles.filter((file) => isInsideDir(routesRoot, file));
const usageRoots = [
  ...routeFiles,
  ...(codeFileSet.has(mainEntry) ? [mainEntry] : [])
].sort();
const reachable = new Set<string>();
const stack = [...usageRoots];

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

const pageFiles = codeFiles.filter((file) => isInsideDir(pagesRoot, file));
const candidates = pageFiles
  .map<Candidate>((filePath) => ({
    file: filePath,
    incoming: (reverseGraph.get(filePath) ?? [])
      .filter((importer) => !reachable.has(importer))
      .sort(),
    reachable: reachable.has(filePath)
  }))
  .filter((candidate) => !candidate.reachable)
  .sort((left, right) => left.file.localeCompare(right.file));

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        totalFiles: codeFiles.length,
        totalPageFiles: pageFiles.length,
        usageRootCount: usageRoots.length,
        usageRoots: usageRoots.map(formatRelative),
        unresolvedDynamicImporters: [...unresolvedDynamicImporters].sort(),
        unused: candidates.map((candidate) => ({
          file: formatRelative(candidate.file),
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
  console.log(
    `Usage roots: ${usageRoots.length} route files + main.tsx | scanned page files: ${pageFiles.length}`
  );
  console.log(`Unused page files: ${candidates.length}`);

  if (unresolvedDynamicImporters.size > 0) {
    console.log();
    console.log(
      `Non-literal dynamic import sites: ${unresolvedDynamicImporters.size}. These are treated conservatively by only reporting page files with no static/import-glob path from usage roots.`
    );
    if (options.verbose) {
      for (const importer of [...unresolvedDynamicImporters].sort()) {
        console.log(`- ${importer}`);
      }
    }
  }

  console.log();

  if (candidates.length === 0) {
    console.log('No unused page files found under src/pages.');
  } else {
    console.log('Unused page files under src/pages:');
    for (const candidate of candidates) {
      const refs =
        candidate.incoming.length > 0
          ? ` (${candidate.incoming.length} dead ref${candidate.incoming.length === 1 ? '' : 's'})`
          : '';
      console.log(`- ${formatRelative(candidate.file)}${refs}`);
    }
  }
}
