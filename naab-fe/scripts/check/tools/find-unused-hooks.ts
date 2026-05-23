import { dirname, join, relative, resolve } from 'node:path';
import * as ts from 'typescript';
import {
  filterCachedUnusedExports,
  readUnusedExportsCache
} from './shared/unused-exports-cache';

const repoRoot = resolve('.');

interface CliOptions {
  json: boolean;
  verbose: boolean;
  limit: number | null;
  includeTypes: boolean;
  checkReturnProperties: boolean;
  checkLocalFunctions: boolean;
}

interface UnusedHookExport {
  file: string;
  name: string;
  kind: string;
  line: number;
}

interface UnusedHookLocalFunction {
  file: string;
  name: string;
  line: number;
}

interface UnusedHookReturnProperty {
  file: string;
  hookName: string;
  propertyName: string;
  line: number;
}

interface UnusedHooksReport {
  hookFilesScanned: number;
  unusedExportCount: number;
  unusedLocalFunctionCount: number;
  unusedReturnPropertyCount: number;
  unusedExports: UnusedHookExport[];
  unusedLocalFunctions: UnusedHookLocalFunction[];
  unusedReturnProperties: UnusedHookReturnProperty[];
}

const EXPORT_KINDS = ['function', 'const', 'let', 'var'] as const;
const EXPORT_KINDS_WITH_TYPES = [...EXPORT_KINDS, 'interface', 'type'] as const;

function parseCliArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    json: argv.includes('--json'),
    verbose: argv.includes('--verbose'),
    limit: null,
    includeTypes: argv.includes('--include-types'),
    checkReturnProperties: argv.includes('--return-properties'),
    checkLocalFunctions: argv.includes('--local-functions')
  };
  const limitArg = argv.find((arg) => arg.startsWith('--limit='));
  if (limitArg) {
    const value = Number.parseInt(limitArg.slice('--limit='.length), 10);
    if (!Number.isNaN(value) && value > 0) options.limit = value;
  }
  return options;
}

const toPosix = (filePath: string) => filePath.replaceAll('\\', '/');
const formatRelative = (filePath: string) => toPosix(relative(repoRoot, filePath));

function isHookSourceFile(filePath: string): boolean {
  const posix = toPosix(filePath);
  return (
    posix.includes('/src/hooks/') &&
    (posix.endsWith('.ts') || posix.endsWith('.tsx')) &&
    !posix.endsWith('.d.ts')
  );
}

function exitWithConfigError(message: string): never {
  console.error(message);
  process.exit(1);
}

function loadProgram(): ts.Program {
  const configPath = ts.findConfigFile(repoRoot, ts.sys.fileExists, 'tsconfig.json');
  if (!configPath) exitWithConfigError('tsconfig.json not found.');

  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  if (configFile.error) {
    exitWithConfigError(
      ts.flattenDiagnosticMessageText(configFile.error.messageText, '\n')
    );
  }

  const parsed = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    dirname(configPath)
  );
  if (parsed.errors.length > 0) {
    for (const error of parsed.errors) {
      console.error(ts.flattenDiagnosticMessageText(error.messageText, '\n'));
    }
    process.exit(1);
  }

  return ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options });
}

async function loadUnusedHookExports(
  includeTypes: boolean
): Promise<UnusedHookExport[]> {
  if (readUnusedExportsCache()) {
    const allowedKinds = new Set(
      includeTypes ? EXPORT_KINDS_WITH_TYPES : EXPORT_KINDS
    );

    return filterCachedUnusedExports({
      pathFilter: 'hooks',
      includeTypes
    })
      .filter((item) => allowedKinds.has(item.kind))
      .map((item) => ({
        file: item.file,
        name: item.name,
        kind: item.kind,
        line: item.line
      }))
      .sort(compareByFileLineName);
  }

  const proc = Bun.spawn(
    [
      'bun',
      'run',
      'scripts/check/tools/find-unused-exports.ts',
      '--json',
      '--path=/hooks/'
    ],
    { cwd: repoRoot, stdout: 'pipe', stderr: 'inherit' }
  );

  const stdout = await new Response(proc.stdout).text();
  await proc.exited;

  if (proc.exitCode !== 0) {
    console.error(
      `find-unused-exports.ts exited with code ${proc.exitCode ?? 'unknown'}`
    );
    if (stdout.trim()) console.error(stdout);
    process.exit(proc.exitCode ?? 1);
  }

  let payload: {
    unused?: { file: string; name: string; kind: string; line: number }[];
  };
  try {
    payload = JSON.parse(stdout) as typeof payload;
  } catch (error) {
    console.error('Failed to parse JSON from find-unused-exports.ts');
    console.error(error);
    console.error(stdout);
    process.exit(1);
  }

  const allowedKinds = new Set(
    includeTypes ? EXPORT_KINDS_WITH_TYPES : EXPORT_KINDS
  );

  return (payload.unused ?? [])
    .filter((item) => allowedKinds.has(item.kind))
    .map((item) => ({
      file: item.file,
      name: item.name,
      kind: item.kind,
      line: item.line
    }))
    .sort(compareByFileLineName);
}

const getLineNumber = (sourceFile: ts.SourceFile, node: ts.Node) =>
  sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;

function isUseHookName(name: string): boolean {
  return name.startsWith('use') && name.length > 3 && name[3] === name[3].toUpperCase();
}

const hasExportModifier = (modifiers: ts.NodeArray<ts.ModifierLike> | undefined) =>
  modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) ?? false;

function compareByFileLineName<T extends { file: string; line: number; name: string }>(
  left: T,
  right: T
): number {
  return (
    left.file.localeCompare(right.file) ||
    left.line - right.line ||
    left.name.localeCompare(right.name)
  );
}

function collectHookReturnProperties(
  hookFn: ts.FunctionDeclaration,
  checker: ts.TypeChecker
): string[] {
  const signature = checker.getSignatureFromDeclaration(hookFn);
  if (!signature) return [];

  const returnType = checker.getReturnTypeOfSignature(signature);
  if (!(returnType.flags & ts.TypeFlags.Object)) return [];

  return returnType
    .getProperties()
    .map((property) => property.getName())
    .filter((name) => name !== '__proto__')
    .sort();
}

function collectHookTypeAliases(sourceFile: ts.SourceFile): Map<string, string> {
  const hookTypeToHookFn = new Map<string, string>();

  for (const statement of sourceFile.statements) {
    if (!ts.isTypeAliasDeclaration(statement)) continue;

    const typeNode = statement.type;
    if (
      !ts.isTypeReferenceNode(typeNode) ||
      typeNode.typeName.getText(sourceFile) !== 'ReturnType' ||
      !typeNode.typeArguments?.length
    ) {
      continue;
    }

    const arg = typeNode.typeArguments[0];
    if (ts.isTypeQueryNode(arg) && ts.isIdentifier(arg.exprName)) {
      const hookFnName = arg.exprName.text;
      if (isUseHookName(hookFnName)) {
        hookTypeToHookFn.set(statement.name.text, hookFnName);
      }
    }
  }

  return hookTypeToHookFn;
}

function collectHookTypeConsumers(
  program: ts.Program,
  hookTypeNames: Set<string>
): Map<string, Set<string>> {
  const consumersByHookType = new Map<string, Set<string>>();

  const visit = (node: ts.Node, sourceFile: ts.SourceFile): void => {
    if (
      (ts.isPropertySignature(node) || ts.isPropertyDeclaration(node)) &&
      node.type &&
      ts.isIdentifier(node.name)
    ) {
      const trimmed = node.type.getText(sourceFile).replace(/^typeof\s+/, '').trim();
      if (hookTypeNames.has(trimmed)) {
        const roots = consumersByHookType.get(trimmed) ?? new Set<string>();
        roots.add(node.name.text);
        consumersByHookType.set(trimmed, roots);
      }
    }
    ts.forEachChild(node, (child) => visit(child, sourceFile));
  };

  for (const sourceFile of program.getSourceFiles()) {
    if (!sourceFile.isDeclarationFile) visit(sourceFile, sourceFile);
  }

  return consumersByHookType;
}

function addHookCallRoot(roots: Set<string>, parent: ts.Node | undefined): void {
  if (
    parent &&
    (ts.isVariableDeclaration(parent) ||
      ts.isPropertyAssignment(parent) ||
      ts.isJsxAttribute(parent)) &&
    ts.isIdentifier(parent.name)
  ) {
    roots.add(parent.name.text);
  }
}

function collectHookCallRoots(program: ts.Program, hookName: string): Set<string> {
  const roots = new Set<string>();

  const visit = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === hookName
    ) {
      addHookCallRoot(roots, node.parent);
    }
    ts.forEachChild(node, visit);
  };

  for (const sourceFile of program.getSourceFiles()) {
    if (!sourceFile.isDeclarationFile) visit(sourceFile);
  }

  return roots;
}

function countSymbolReferences(
  languageService: ts.LanguageService,
  node: ts.Identifier,
  sourceFile: ts.SourceFile
): number {
  const references = languageService.findReferences(
    sourceFile.fileName,
    node.getStart(sourceFile) + 1
  );
  return (
    references?.reduce((count, entry) => count + entry.references.length, 0) ?? 0
  );
}

function createLanguageServiceHost(program: ts.Program): ts.LanguageServiceHost {
  return {
    getScriptFileNames: () => program.getRootFileNames(),
    getScriptVersion: () => '0',
    getScriptSnapshot: (fileName) => {
      const source = program.getSourceFile(fileName);
      return source ? ts.ScriptSnapshot.fromString(source.getFullText()) : undefined;
    },
    getCurrentDirectory: () => repoRoot,
    getCompilationSettings: () => program.getCompilerOptions(),
    getDefaultLibFileName: (options) => ts.getDefaultLibFilePath(options),
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory
  };
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function isPropertyUsedInProject(
  propertyName: string,
  hookName: string,
  roots: Set<string>,
  fileSources: Map<string, string>
): boolean {
  const patterns = [
    new RegExp(
      `\\b${escapeRegex(hookName)}\\(\\)(?:\\?\\.|\\.)${escapeRegex(propertyName)}\\b`
    ),
    new RegExp(
      `\\{[^}]*\\b${escapeRegex(propertyName)}\\b[^}]*\\}\\s*=\\s*${escapeRegex(hookName)}\\(\\)`
    )
  ];

  for (const root of roots) {
    patterns.push(
      new RegExp(
        `\\b${escapeRegex(root)}(?:\\?\\.|\\.)${escapeRegex(propertyName)}\\b`
      ),
      new RegExp(
        `\\{[^}]*\\b${escapeRegex(propertyName)}\\b[^}]*\\}\\s*=\\s*${escapeRegex(root)}\\b`
      )
    );
  }

  for (const source of fileSources.values()) {
    if (patterns.some((pattern) => pattern.test(source))) return true;
  }

  return false;
}

function findUnusedLocalFunctions(
  languageService: ts.LanguageService,
  hookFiles: ts.SourceFile[]
): UnusedHookLocalFunction[] {
  const unused: UnusedHookLocalFunction[] = [];

  for (const sourceFile of hookFiles) {
    for (const statement of sourceFile.statements) {
      if (
        !ts.isFunctionDeclaration(statement) ||
        !statement.name ||
        hasExportModifier(statement.modifiers)
      ) {
        continue;
      }

      if (
        countSymbolReferences(languageService, statement.name, sourceFile) <= 1
      ) {
        unused.push({
          file: formatRelative(sourceFile.fileName),
          name: statement.name.text,
          line: getLineNumber(sourceFile, statement.name)
        });
      }
    }
  }

  return unused.sort(compareByFileLineName);
}

function findUnusedReturnProperties(
  program: ts.Program,
  checker: ts.TypeChecker,
  hookFiles: ts.SourceFile[],
  fileSources: Map<string, string>
): UnusedHookReturnProperty[] {
  const hookTypeNames = new Set<string>();
  const hookTypeToHookFn = new Map<string, string>();

  for (const sourceFile of hookFiles) {
    for (const [typeName, hookFnName] of collectHookTypeAliases(sourceFile)) {
      hookTypeNames.add(typeName);
      hookTypeToHookFn.set(typeName, hookFnName);
    }
  }

  const consumersByHookType = collectHookTypeConsumers(program, hookTypeNames);
  const unused: UnusedHookReturnProperty[] = [];

  for (const sourceFile of hookFiles) {
    for (const statement of sourceFile.statements) {
      if (
        !ts.isFunctionDeclaration(statement) ||
        !statement.name ||
        !isUseHookName(statement.name.text) ||
        !hasExportModifier(statement.modifiers)
      ) {
        continue;
      }

      const hookName = statement.name.text;
      const properties = collectHookReturnProperties(statement, checker);
      if (properties.length === 0) continue;

      const roots = collectHookCallRoots(program, hookName);
      for (const [typeName, mappedHookName] of hookTypeToHookFn) {
        if (mappedHookName !== hookName) continue;
        consumersByHookType.get(typeName)?.forEach((root) => roots.add(root));
      }

      for (const propertyName of properties) {
        if (isPropertyUsedInProject(propertyName, hookName, roots, fileSources)) {
          continue;
        }
        unused.push({
          file: formatRelative(sourceFile.fileName),
          hookName,
          propertyName,
          line: getLineNumber(sourceFile, statement.name)
        });
      }
    }
  }

  return unused.sort(
    (left, right) =>
      left.file.localeCompare(right.file) ||
      left.hookName.localeCompare(right.hookName) ||
      left.propertyName.localeCompare(right.propertyName)
  );
}

const applyLimit = <T>(items: T[], limit: number | null) =>
  limit ? items.slice(0, limit) : items;

async function countHookFiles(): Promise<number> {
  const glob = new Bun.Glob('src/hooks/**/*.{ts,tsx}');
  let count = 0;
  for await (const _file of glob.scan({ cwd: repoRoot, onlyFiles: true })) count += 1;
  return count;
}

function stripCommentsForScan(source: string): string {
  let result = '';
  let i = 0;
  let stringChar: string | null = null;

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (stringChar) {
      result += ch;
      if (ch === '\\' && i + 1 < source.length) {
        result += source[i + 1];
        i += 2;
        continue;
      }
      if (ch === stringChar) stringChar = null;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') result += '\n';
        i += 1;
      }
      i += 2;
      continue;
    }

    if (ch === '"' || ch === "'") {
      stringChar = ch;
      result += ch;
      i += 1;
      continue;
    }

    result += ch;
    i += 1;
  }

  return result;
}

function printMoreIfLimited(
  options: CliOptions,
  total: number,
  shown: number,
  label: string,
  prefix = '    '
): void {
  if (options.limit && total > shown) {
    console.log(`${prefix}... ${total - shown} more ${label}`);
  }
}

function printHumanReport(
  report: UnusedHooksReport,
  options: CliOptions,
  totalIssues: number
): void {
  console.log(`Scanned ${report.hookFilesScanned} hook files under src/hooks`);
  console.log(
    `Unused hook symbols: ${totalIssues} (${report.unusedExportCount} exports, ${report.unusedLocalFunctionCount} local functions, ${report.unusedReturnPropertyCount} return properties)`
  );
  console.log();

  if (totalIssues === 0) {
    console.log('No unused hook symbols found.');
    return;
  }

  if (report.unusedExports.length > 0) {
    console.log('Unused exports in hook files:');
    let currentFile: string | null = null;
    for (const item of report.unusedExports) {
      if (item.file !== currentFile) {
        currentFile = item.file;
        console.log(`  ${item.file}`);
      }
      console.log(`    - ${item.name} [${item.kind}] :${item.line}`);
    }
    printMoreIfLimited(
      options,
      report.unusedExportCount,
      report.unusedExports.length,
      'exports'
    );
    console.log();
  }

  if (report.unusedLocalFunctions.length > 0) {
    console.log('Unused module-level functions in hook files:');
    for (const item of report.unusedLocalFunctions) {
      console.log(`  - ${item.file}:${item.line} ${item.name}()`);
    }
    printMoreIfLimited(
      options,
      report.unusedLocalFunctionCount,
      report.unusedLocalFunctions.length,
      'local functions',
      '  '
    );
    console.log();
  }

  if (report.unusedReturnProperties.length > 0) {
    console.log('Unused return properties from hooks:');
    for (const item of report.unusedReturnProperties) {
      console.log(
        `  - ${item.file}:${item.line} ${item.hookName}().${item.propertyName}`
      );
    }
    printMoreIfLimited(
      options,
      report.unusedReturnPropertyCount,
      report.unusedReturnProperties.length,
      'return properties',
      '  '
    );
    console.log();
  }

  if (!options.verbose) {
    console.log(
      'Run with --verbose for full output, --include-types for unused type/interface exports, --return-properties or --local-functions for deeper analysis, or --json for machine-readable output.'
    );
  }
}

const options = parseCliArgs(process.argv.slice(2));
const unusedExports = await loadUnusedHookExports(options.includeTypes);

let unusedLocalFunctions: UnusedHookLocalFunction[] = [];
let unusedReturnProperties: UnusedHookReturnProperty[] = [];
let hookFilesScanned = 0;

if (options.checkLocalFunctions || options.checkReturnProperties) {
  const program = loadProgram();
  const checker = program.getTypeChecker();
  const hookFiles = program
    .getSourceFiles()
    .filter((sourceFile) => isHookSourceFile(sourceFile.fileName));
  hookFilesScanned = hookFiles.length;

  if (options.checkLocalFunctions) {
    unusedLocalFunctions = findUnusedLocalFunctions(
      ts.createLanguageService(
        createLanguageServiceHost(program),
        ts.createDocumentRegistry()
      ),
      hookFiles
    );
  }

  if (options.checkReturnProperties) {
    const fileSources = new Map<string, string>();
    for (const sourceFile of program.getSourceFiles()) {
      if (!sourceFile.isDeclarationFile) {
        fileSources.set(
          sourceFile.fileName,
          stripCommentsForScan(sourceFile.getFullText())
        );
      }
    }
    unusedReturnProperties = findUnusedReturnProperties(
      program,
      checker,
      hookFiles,
      fileSources
    );
  }
} else {
  hookFilesScanned = await countHookFiles();
}

const report: UnusedHooksReport = {
  hookFilesScanned,
  unusedExportCount: unusedExports.length,
  unusedLocalFunctionCount: unusedLocalFunctions.length,
  unusedReturnPropertyCount: unusedReturnProperties.length,
  unusedExports: applyLimit(unusedExports, options.limit),
  unusedLocalFunctions: applyLimit(unusedLocalFunctions, options.limit),
  unusedReturnProperties: applyLimit(unusedReturnProperties, options.limit)
};

const totalIssues =
  report.unusedExportCount +
  report.unusedLocalFunctionCount +
  report.unusedReturnPropertyCount;

if (options.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  printHumanReport(report, options, totalIssues);
}

process.exit(totalIssues > 0 ? 1 : 0);
