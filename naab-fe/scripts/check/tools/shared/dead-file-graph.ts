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

export const CODE_EXTENSIONS = [
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs'
] as const;

export const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/build/',
  '/.cache/',
  '/.turbo/'
] as const;

export const FE_EXPORT_CHECK_EXTRA_IGNORED_SEGMENTS = [
  '/convex-dist/',
  '/.convex-source/',
  '/eslint-local-rules/'
] as const;

export interface ListRepoFilesOptions {
  extraIgnoredSegments?: readonly string[];
}

const CODE_EXT_SET = new Set<string>(CODE_EXTENSIONS);

const SCRIPT_KIND_BY_EXT: Record<string, ts.ScriptKind> = {
  '.tsx': ts.ScriptKind.TSX,
  '.jsx': ts.ScriptKind.JSX,
  '.js': ts.ScriptKind.JS,
  '.mjs': ts.ScriptKind.JS,
  '.cjs': ts.ScriptKind.JS
};

export interface DependencyScan {
  dependencies: string[];
  unresolvedDynamicImports: string[];
}

export interface DeadFileGraph {
  repoRoot: string;
  srcRoot: string;
  codeFiles: string[];
  codeFileSet: Set<string>;
  graph: Map<string, string[]>;
  reverseGraph: Map<string, string[]>;
  unresolvedDynamicImporters: Set<string>;
}

export function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

export function formatRelative(repoRoot: string, filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

export function isUnderDirectory(rootDir: string, filePath: string): boolean {
  const relativePath = relative(rootDir, filePath);

  return (
    relativePath === '' ||
    (!relativePath.startsWith('..') && !isAbsolute(relativePath))
  );
}

function createIgnoredPathMatcher(extraIgnoredSegments: readonly string[] = []) {
  const segments = [...IGNORED_SEGMENTS, ...extraIgnoredSegments];

  return (filePath: string): boolean => {
    const normalized = `/${toPosix(filePath)}/`;

    return segments.some((segment) => normalized.includes(segment));
  };
}

export async function listRepoFiles(
  repoRoot: string,
  pattern = '**/*',
  options: ListRepoFilesOptions = {}
): Promise<string[]> {
  const isIgnoredPath = createIgnoredPathMatcher(options.extraIgnoredSegments ?? []);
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

export function isCodeFile(filePath: string): boolean {
  return CODE_EXT_SET.has(extname(filePath));
}

function getScriptKind(filePath: string): ts.ScriptKind {
  return SCRIPT_KIND_BY_EXT[extname(filePath)] ?? ts.ScriptKind.TS;
}

export function readCompilerOptions(repoRoot: string): ts.CompilerOptions {
  const tsconfigPath = ts.findConfigFile(repoRoot, ts.sys.fileExists);

  if (!tsconfigPath) {
    return {};
  }

  const config = ts.readConfigFile(tsconfigPath, ts.sys.readFile);

  if (config.error) {
    const message = ts.flattenDiagnosticMessageText(
      config.error.messageText,
      '\n'
    );
    throw new Error(`Failed to read ${tsconfigPath}: ${message}`);
  }

  return ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    dirname(tsconfigPath)
  ).options;
}

export function createModuleResolver(
  repoRoot: string,
  compilerOptions: ts.CompilerOptions,
  codeFiles: Set<string>
): (specifier: string, importer: string) => string | null {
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
    ).resolvedModule;

    if (!resolved) {
      return null;
    }

    const resolvedFileName = normalize(resolved.resolvedFileName);

    return codeFiles.has(resolvedFileName) ? resolvedFileName : null;
  };
}

function getLiteralText(node: ts.Node): string | null {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }

  return null;
}

function getImportTypeSpecifier(node: ts.ImportTypeNode): string | null {
  const argument = node.argument;

  if (!ts.isLiteralTypeNode(argument)) {
    return null;
  }

  return getLiteralText(argument.literal);
}

function collectGlobSpecifiers(node: ts.Expression): string[] {
  const literal = getLiteralText(node);

  if (literal) {
    return [literal];
  }

  if (!ts.isArrayLiteralExpression(node)) {
    return [];
  }

  return node.elements
    .map((element) => getLiteralText(element))
    .filter((specifier): specifier is string => !!specifier);
}

async function resolveGlobSpecifier(
  repoRoot: string,
  srcRoot: string,
  specifier: string,
  importer: string,
  codeFiles: Set<string>
): Promise<string[]> {
  let absolutePattern: string | null = null;

  if (specifier.startsWith('@/')) {
    absolutePattern = join(srcRoot, specifier.slice(2));
  } else if (specifier.startsWith('./') || specifier.startsWith('../')) {
    absolutePattern = resolve(dirname(importer), specifier);
  }

  if (!absolutePattern) {
    return [];
  }

  const relativePattern = toPosix(relative(repoRoot, absolutePattern));
  const glob = new Bun.Glob(relativePattern);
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
  repoRoot: string,
  srcRoot: string,
  filePath: string,
  codeFiles: Set<string>,
  resolveModule: (specifier: string, importer: string) => string | null
): Promise<DependencyScan> {
  if (!existsSync(filePath)) {
    return { dependencies: [], unresolvedDynamicImports: [] };
  }

  const sourceFile = ts.createSourceFile(
    filePath,
    readFileSync(filePath, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    getScriptKind(filePath)
  );
  const dependencies = new Set<string>();
  const globSpecifiers = new Set<string>();
  const unresolvedDynamicImports: string[] = [];

  function addResolvedDependency(specifier: string): void {
    const resolved = resolveModule(specifier, filePath);

    if (resolved) {
      dependencies.add(resolved);
    }
  }

  function visit(node: ts.Node): void {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier
    ) {
      const specifier = getLiteralText(node.moduleSpecifier);

      if (specifier) {
        addResolvedDependency(specifier);
      }
    } else if (ts.isImportTypeNode(node)) {
      const specifier = getImportTypeSpecifier(node);

      if (specifier) {
        addResolvedDependency(specifier);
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
        const argument = node.arguments[0];
        const specifier = argument ? getLiteralText(argument) : null;

        if (specifier) {
          addResolvedDependency(specifier);
        } else {
          unresolvedDynamicImports.push(formatRelative(repoRoot, filePath));
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  for (const specifier of globSpecifiers) {
    for (const resolved of await resolveGlobSpecifier(
      repoRoot,
      srcRoot,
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

export async function buildDeadFileGraph(
  repoRoot: string,
  srcRoot: string,
  options: ListRepoFilesOptions = {}
): Promise<DeadFileGraph> {
  const codeFiles = (await listRepoFiles(repoRoot, '**/*', options))
    .filter(isCodeFile)
    .filter((filePath) => existsSync(filePath));
  const codeFileSet = new Set(codeFiles);
  const resolveModule = createModuleResolver(
    repoRoot,
    readCompilerOptions(repoRoot),
    codeFileSet
  );
  const graph = new Map<string, string[]>();
  const reverseGraph = new Map<string, string[]>();
  const unresolvedDynamicImporters = new Set<string>();

  for (const filePath of codeFiles) {
    const scan = await collectDependencies(
      repoRoot,
      srcRoot,
      filePath,
      codeFileSet,
      resolveModule
    );
    graph.set(filePath, scan.dependencies);

    for (const importer of scan.unresolvedDynamicImports) {
      unresolvedDynamicImporters.add(importer);
    }

    for (const dependency of scan.dependencies) {
      const importers = reverseGraph.get(dependency);

      if (importers) {
        importers.push(filePath);
      } else {
        reverseGraph.set(dependency, [filePath]);
      }
    }
  }

  return {
    repoRoot,
    srcRoot,
    codeFiles,
    codeFileSet,
    graph,
    reverseGraph,
    unresolvedDynamicImporters
  };
}

export function computeReachable(
  graph: Map<string, string[]>,
  usageRoots: string[]
): Set<string> {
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

  return reachable;
}

export function findNearestLiveAncestors(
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
