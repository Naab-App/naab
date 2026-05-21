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
const dialogsRoot = join(srcRoot, 'components', 'dialogts');
const dialogsStoreRoot = join(srcRoot, 'stores', 'dialogs');

const CODE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'] as const;
const DIALOG_EXTENSIONS = ['.tsx', '.jsx'] as const;
const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/build/',
  '/.cache/',
  '/.turbo/'
] as const;

type CandidateKind = 'dialog' | 'support';

interface Candidate {
  file: string;
  kind: CandidateKind;
  incoming: string[];
  reachable: boolean;
}

interface DependencyScan {
  dependencies: string[];
  unresolvedDynamicImports: string[];
}

const cliArgv = process.argv.slice(2);
const options = {
  json: cliArgv.includes('--json'),
  includeSupport: cliArgv.includes('--include-support'),
  verbose: cliArgv.includes('--verbose')
};

const toPosix = (filePath: string) => filePath.replaceAll('\\', '/');
const formatRelative = (filePath: string) => toPosix(relative(repoRoot, filePath));

const isIgnoredPath = (filePath: string) => {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
};

const hasExtension =
  (extensions: readonly string[]) => (filePath: string) =>
    extensions.includes(extname(filePath) as (typeof extensions)[number]);

const isCodeFile = hasExtension(CODE_EXTENSIONS);
const isDialogFile = hasExtension(DIALOG_EXTENSIONS);

const isInsideDir = (root: string, filePath: string) => {
  const rel = relative(root, filePath);
  return rel === '' || (!!rel && !rel.startsWith('..') && !isAbsolute(rel));
};

const isInsideDialogs = (filePath: string) => isInsideDir(dialogsRoot, filePath);
const isInsideDialogsStore = (filePath: string) =>
  isInsideDir(dialogsStoreRoot, filePath);
const isUsageRoot = (filePath: string) =>
  !isInsideDialogs(filePath) || isInsideDialogsStore(filePath);

function getScriptKind(filePath: string): ts.ScriptKind {
  switch (extname(filePath)) {
    case '.tsx':
      return ts.ScriptKind.TSX;
    case '.jsx':
      return ts.ScriptKind.JSX;
    case '.js':
    case '.mjs':
    case '.cjs':
      return ts.ScriptKind.JS;
    default:
      return ts.ScriptKind.TS;
  }
}

function readCompilerOptions(): ts.CompilerOptions {
  const tsconfigPath = ts.findConfigFile(repoRoot, ts.sys.fileExists);
  if (!tsconfigPath) return {};

  const config = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
  if (config.error) {
    throw new Error(
      `Failed to read ${tsconfigPath}: ${ts.flattenDiagnosticMessageText(config.error.messageText, '\n')}`
    );
  }

  return ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(tsconfigPath))
    .options;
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
    ).resolvedModule;
    if (!resolved) return null;

    const path = normalize(resolved.resolvedFileName);
    return codeFiles.has(path) ? path : null;
  };
}

const getLiteralText = (node: ts.Node): string | null =>
  ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)
    ? node.text
    : null;

function getImportTypeSpecifier(node: ts.ImportTypeNode): string | null {
  const argument = node.argument;
  return ts.isLiteralTypeNode(argument)
    ? getLiteralText(argument.literal)
    : null;
}

const collectGlobSpecifiers = (node: ts.Expression): string[] => {
  const literal = getLiteralText(node);
  if (literal) return [literal];
  if (!ts.isArrayLiteralExpression(node)) return [];

  return node.elements
    .map((element) => getLiteralText(element))
    .filter((specifier): specifier is string => !!specifier);
};

async function listFiles(pattern: string): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob(pattern);

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    const fullPath = normalize(join(repoRoot, file));
    if (!isIgnoredPath(fullPath) && existsSync(fullPath)) files.push(fullPath);
  }

  return files.sort();
}

async function resolveGlobSpecifier(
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

  if (!absolutePattern) return [];

  const glob = new Bun.Glob(toPosix(relative(repoRoot, absolutePattern)));
  const resolved: string[] = [];

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    const fullPath = normalize(join(repoRoot, file));
    if (codeFiles.has(fullPath)) resolved.push(fullPath);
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
    getScriptKind(filePath)
  );
  const dependencies = new Set<string>();
  const globSpecifiers = new Set<string>();
  const unresolvedDynamicImports: string[] = [];

  const addResolved = (specifier: string) => {
    const resolved = resolveModule(specifier, filePath);
    if (resolved) dependencies.add(resolved);
  };

  const visit = (node: ts.Node): void => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier
    ) {
      const specifier = getLiteralText(node.moduleSpecifier);
      if (specifier) addResolved(specifier);
    } else if (ts.isImportTypeNode(node)) {
      const specifier = getImportTypeSpecifier(node);
      if (specifier) addResolved(specifier);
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
        const specifier = node.arguments[0]
          ? getLiteralText(node.arguments[0])
          : null;

        if (specifier) addResolved(specifier);
        else unresolvedDynamicImports.push(formatRelative(filePath));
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
  const liveAncestors: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || seen.has(current)) continue;
    seen.add(current);

    if (reachable.has(current)) {
      liveAncestors.push(current);
      continue;
    }

    queue.push(...(reverseGraph.get(current) ?? []));
  }

  return [...new Set(liveAncestors)].sort();
}

function formatCandidate(candidate: Candidate): string {
  const refs =
    candidate.incoming.length > 0
      ? ` (${candidate.incoming.length} dead ref${candidate.incoming.length === 1 ? '' : 's'})`
      : '';

  return `- ${formatRelative(candidate.file)} [${candidate.kind === 'dialog' ? 'dialog' : 'support'}]${refs}`;
}

function pushReverseEdge(
  reverseGraph: Map<string, string[]>,
  dependency: string,
  importer: string
): void {
  const existing = reverseGraph.get(dependency);
  if (existing) existing.push(importer);
  else reverseGraph.set(dependency, [importer]);
}

const allRepoFiles = await listFiles('**/*');
const codeFiles = allRepoFiles.filter(isCodeFile);
const codeFileSet = new Set(codeFiles);
const resolveModule = createResolver(readCompilerOptions(), codeFileSet);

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
    pushReverseEdge(reverseGraph, dependency, filePath);
  }
}

const usageRoots = codeFiles.filter(isUsageRoot).sort();
const reachable = new Set<string>();
const stack = [...usageRoots];

while (stack.length > 0) {
  const current = stack.pop();
  if (!current || reachable.has(current)) continue;

  reachable.add(current);

  for (const dependency of graph.get(current) ?? []) {
    if (!reachable.has(dependency)) stack.push(dependency);
  }
}

const dialogFiles = codeFiles.filter(isInsideDialogs);
const candidates = dialogFiles
  .map<Candidate>((filePath) => ({
    file: filePath,
    kind: isDialogFile(filePath) ? 'dialog' : 'support',
    incoming: (reverseGraph.get(filePath) ?? [])
      .filter((importer) => !reachable.has(importer))
      .sort(),
    reachable: reachable.has(filePath)
  }))
  .filter((candidate) => !candidate.reachable)
  .filter((candidate) => options.includeSupport || candidate.kind === 'dialog')
  .sort((left, right) => left.file.localeCompare(right.file));

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        totalFiles: codeFiles.length,
        totalDialogs: dialogFiles.filter(isDialogFile).length,
        usageRootCount: usageRoots.length,
        usageRoots: usageRoots.map(formatRelative),
        dialogStoreRoots: codeFiles
          .filter(isInsideDialogsStore)
          .map(formatRelative),
        unresolvedDynamicImporters: [...unresolvedDynamicImporters].sort(),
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
    dialog: candidates.filter((candidate) => candidate.kind === 'dialog'),
    support: candidates.filter((candidate) => candidate.kind === 'support')
  };

  console.log(
    `Usage roots: ${usageRoots.length} files outside src/components/dialogts | scanned dialog files: ${dialogFiles.filter(isDialogFile).length}`
  );
  console.log(
    `Unused dialog files: ${byKind.dialog.length}${
      options.includeSupport
        ? ` | unused support files: ${byKind.support.length}`
        : ''
    }`
  );

  if (unresolvedDynamicImporters.size > 0) {
    console.log();
    console.log(
      `Non-literal dynamic import sites: ${unresolvedDynamicImporters.size}. These are treated conservatively by only reporting files with no static/import-glob path from usage roots.`
    );
    if (options.verbose) {
      for (const importer of [...unresolvedDynamicImporters].sort()) {
        console.log(`- ${importer}`);
      }
    }
  }

  console.log();

  if (byKind.dialog.length === 0) {
    console.log('No unused dialog files found under src/components/dialogts.');
  } else {
    console.log('Unused dialog files under src/components/dialogts:');
    for (const candidate of byKind.dialog) {
      console.log(formatCandidate(candidate));
    }
  }

  if (options.includeSupport && byKind.support.length > 0) {
    console.log();
    console.log('Unused support files under src/components/dialogts:');
    for (const candidate of byKind.support) {
      console.log(formatCandidate(candidate));
    }
  }
}
