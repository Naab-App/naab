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

interface CliOptions {
  json: boolean;
  includeSupport: boolean;
  verbose: boolean;
}

interface DependencyScan {
  dependencies: string[];
  unresolvedDynamicImports: string[];
}

interface TsConfig {
  compilerOptions: ts.CompilerOptions;
}

function parseCliArgs(argv: string[]): CliOptions {
  return {
    json: argv.includes('--json'),
    includeSupport: argv.includes('--include-support'),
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

function isCodeFile(filePath: string): boolean {
  return CODE_EXTENSIONS.includes(
    extname(filePath) as (typeof CODE_EXTENSIONS)[number]
  );
}

function isDialogFile(filePath: string): boolean {
  return DIALOG_EXTENSIONS.includes(
    extname(filePath) as (typeof DIALOG_EXTENSIONS)[number]
  );
}

function isInsideDialogs(filePath: string): boolean {
  const relativePath = relative(dialogsRoot, filePath);

  return (
    relativePath === '' ||
    (!!relativePath &&
      !relativePath.startsWith('..') &&
      !isAbsolute(relativePath))
  );
}

function isInsideDialogsStore(filePath: string): boolean {
  const relativePath = relative(dialogsStoreRoot, filePath);

  return (
    relativePath === '' ||
    (!!relativePath &&
      !relativePath.startsWith('..') &&
      !isAbsolute(relativePath))
  );
}

function isDialogCandidate(filePath: string): CandidateKind {
  return isDialogFile(filePath) ? 'dialog' : 'support';
}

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

function readTsConfig(): TsConfig {
  const tsconfigPath = ts.findConfigFile(repoRoot, ts.sys.fileExists);

  if (!tsconfigPath) {
    return { compilerOptions: {} };
  }

  const config = ts.readConfigFile(tsconfigPath, ts.sys.readFile);

  if (config.error) {
    const message = ts.flattenDiagnosticMessageText(
      config.error.messageText,
      '\n'
    );
    throw new Error(`Failed to read ${tsconfigPath}: ${message}`);
  }

  const parsed = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    dirname(tsconfigPath)
  );

  return { compilerOptions: parsed.options };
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

    if (!resolved) {
      return null;
    }

    const resolvedFileName = normalize(resolved.resolvedFileName);

    if (!codeFiles.has(resolvedFileName)) {
      return null;
    }

    return resolvedFileName;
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

function isRequireCall(node: ts.CallExpression): boolean {
  return (
    ts.isIdentifier(node.expression) &&
    node.expression.text === 'require' &&
    node.arguments.length > 0
  );
}

function isDynamicImportCall(node: ts.CallExpression): boolean {
  return node.expression.kind === ts.SyntaxKind.ImportKeyword;
}

function isImportMetaGlobCall(
  node: ts.CallExpression,
  sourceFile: ts.SourceFile
): boolean {
  const expressionText = node.expression.getText(sourceFile);

  return (
    expressionText === 'import.meta.glob' ||
    expressionText === 'import.meta.globEager'
  );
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
  filePath: string,
  codeFiles: Set<string>,
  resolveModule: (specifier: string, importer: string) => string | null
): Promise<DependencyScan> {
  const content = readFileSync(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(
    filePath,
    content,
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
      if (isImportMetaGlobCall(node, sourceFile) && node.arguments[0]) {
        for (const specifier of collectGlobSpecifiers(node.arguments[0])) {
          globSpecifiers.add(specifier);
        }
      } else if (isDynamicImportCall(node) || isRequireCall(node)) {
        const argument = node.arguments[0];
        const specifier = argument ? getLiteralText(argument) : null;

        if (specifier) {
          addResolvedDependency(specifier);
        } else {
          unresolvedDynamicImports.push(formatRelative(filePath));
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  for (const specifier of globSpecifiers) {
    const resolvedFiles = await resolveGlobSpecifier(
      specifier,
      filePath,
      codeFiles
    );

    for (const resolved of resolvedFiles) {
      dependencies.add(resolved);
    }
  }

  return {
    dependencies: [...dependencies],
    unresolvedDynamicImports
  };
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function formatCandidate(candidate: Candidate): string {
  const scope = candidate.kind === 'dialog' ? 'dialog' : 'support';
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

function isUsageRoot(filePath: string): boolean {
  if (!isInsideDialogs(filePath)) {
    return true;
  }

  return isInsideDialogsStore(filePath);
}

const options = parseCliArgs(process.argv.slice(2));

const allRepoFiles = await listFiles('**/*');
const codeFiles = allRepoFiles.filter(isCodeFile);
const codeFileSet = new Set(codeFiles);
const { compilerOptions } = readTsConfig();
const resolveModule = createResolver(compilerOptions, codeFileSet);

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
    const existing = reverseGraph.get(dependency) ?? [];
    existing.push(filePath);
    reverseGraph.set(dependency, existing);
  }
}

const usageRoots = codeFiles.filter(isUsageRoot).sort();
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

const dialogFiles = codeFiles.filter((filePath) => isInsideDialogs(filePath));
const candidates = dialogFiles
  .map<Candidate>((filePath) => {
    const incoming = (reverseGraph.get(filePath) ?? []).filter(
      (importer) => !reachable.has(importer)
    );

    return {
      file: filePath,
      kind: isDialogCandidate(filePath),
      incoming: incoming.sort(),
      reachable: reachable.has(filePath)
    };
  })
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
  } as const;

  console.log(
    `Usage roots: ${usageRoots.length} files outside src/components/dialogts | scanned dialog files: ${
      dialogFiles.filter(isDialogFile).length
    }`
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
