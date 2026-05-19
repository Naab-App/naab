import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize, relative, resolve } from 'node:path';
import * as ts from 'typescript';

const repoRoot = resolve('.');
const hooksRoot = join(repoRoot, 'src', 'hooks');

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

function parseCliArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    json: argv.includes('--json'),
    verbose: argv.includes('--verbose'),
    limit: null,
    includeTypes: argv.includes('--include-types'),
    checkReturnProperties: argv.includes('--return-properties'),
    checkLocalFunctions: argv.includes('--local-functions')
  };

  for (const arg of argv) {
    if (arg.startsWith('--limit=')) {
      const value = Number.parseInt(arg.slice('--limit='.length), 10);
      if (!Number.isNaN(value) && value > 0) {
        options.limit = value;
      }
    }
  }

  return options;
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function isHookSourceFile(filePath: string): boolean {
  const posix = toPosix(filePath);
  return (
    posix.includes('/src/hooks/') &&
    (posix.endsWith('.ts') || posix.endsWith('.tsx')) &&
    !posix.endsWith('.d.ts')
  );
}

function loadProgram(): ts.Program {
  const configPath = ts.findConfigFile(
    repoRoot,
    ts.sys.fileExists,
    'tsconfig.json'
  );
  if (!configPath) {
    console.error('tsconfig.json not found.');
    process.exit(1);
  }

  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  if (configFile.error) {
    console.error(
      ts.flattenDiagnosticMessageText(configFile.error.messageText, '\n')
    );
    process.exit(1);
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

  return ts.createProgram({
    rootNames: parsed.fileNames,
    options: parsed.options
  });
}

async function loadUnusedHookExports(
  includeTypes: boolean
): Promise<UnusedHookExport[]> {
  const proc = Bun.spawn(
    [
      'bun',
      'run',
      'scripts/check/tools/find-unused-exports.ts',
      '--json',
      '--path=/hooks/'
    ],
    {
      cwd: repoRoot,
      stdout: 'pipe',
      stderr: 'inherit'
    }
  );

  const stdout = await new Response(proc.stdout).text();
  await proc.exited;

  if (proc.exitCode !== 0) {
    console.error(
      `find-unused-exports.ts exited with code ${proc.exitCode ?? 'unknown'}`
    );
    if (stdout.trim()) {
      console.error(stdout);
    }
    process.exit(proc.exitCode ?? 1);
  }

  let payload: {
    unused?: {
      file: string;
      name: string;
      kind: string;
      line: number;
    }[];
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
    includeTypes
      ? ['function', 'const', 'let', 'var', 'interface', 'type']
      : ['function', 'const', 'let', 'var']
  );

  return (payload.unused ?? [])
    .filter((item) => allowedKinds.has(item.kind))
    .map((item) => ({
      file: item.file,
      name: item.name,
      kind: item.kind,
      line: item.line
    }))
    .sort(
      (left, right) =>
        left.file.localeCompare(right.file) ||
        left.line - right.line ||
        left.name.localeCompare(right.name)
    );
}

function getLineNumber(sourceFile: ts.SourceFile, node: ts.Node): number {
  const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart());
  return line + 1;
}

function isUseHookName(name: string): boolean {
  return name.startsWith('use') && name.length > 3 && name[3] === name[3].toUpperCase();
}

function collectHookReturnProperties(
  hookFn: ts.FunctionDeclaration,
  checker: ts.TypeChecker
): string[] {
  const signature = checker.getSignatureFromDeclaration(hookFn);
  if (!signature) {
    return [];
  }

  const returnType = checker.getReturnTypeOfSignature(signature);
  if (!(returnType.flags & ts.TypeFlags.Object)) {
    return [];
  }

  return returnType
    .getProperties()
    .map((property) => property.getName())
    .filter((name) => name !== '__proto__')
    .sort();
}

function collectHookTypeAliases(
  sourceFile: ts.SourceFile
): Map<string, string> {
  const hookTypeToHookFn = new Map<string, string>();

  for (const statement of sourceFile.statements) {
    if (!ts.isTypeAliasDeclaration(statement)) {
      continue;
    }

    const typeName = statement.name.text;
    const typeNode = statement.type;

    if (
      ts.isTypeReferenceNode(typeNode) &&
      typeNode.typeName.getText(sourceFile) === 'ReturnType' &&
      typeNode.typeArguments &&
      typeNode.typeArguments.length === 1
    ) {
      const arg = typeNode.typeArguments[0];
      if (ts.isTypeQueryNode(arg) && ts.isIdentifier(arg.exprName)) {
        const hookFnName = arg.exprName.text;
        if (isUseHookName(hookFnName)) {
          hookTypeToHookFn.set(typeName, hookFnName);
        }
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

  for (const sourceFile of program.getSourceFiles()) {
    if (sourceFile.isDeclarationFile) {
      continue;
    }

    const visit = (node: ts.Node): void => {
      if (ts.isPropertySignature(node) && node.type && ts.isIdentifier(node.name)) {
        const typeText = node.type.getText(sourceFile);
        const trimmed = typeText.replace(/^typeof\s+/, '').trim();
        if (hookTypeNames.has(trimmed)) {
          const roots = consumersByHookType.get(trimmed) ?? new Set<string>();
          roots.add(node.name.text);
          consumersByHookType.set(trimmed, roots);
        }
      }

      if (
        ts.isPropertyDeclaration(node) &&
        node.type &&
        ts.isIdentifier(node.name)
      ) {
        const typeText = node.type.getText(sourceFile);
        const trimmed = typeText.replace(/^typeof\s+/, '').trim();
        if (hookTypeNames.has(trimmed)) {
          const roots = consumersByHookType.get(trimmed) ?? new Set<string>();
          roots.add(node.name.text);
          consumersByHookType.set(trimmed, roots);
        }
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
  }

  return consumersByHookType;
}

function collectHookCallRoots(
  program: ts.Program,
  hookName: string
): Set<string> {
  const roots = new Set<string>();

  for (const sourceFile of program.getSourceFiles()) {
    if (sourceFile.isDeclarationFile) {
      continue;
    }

    const visit = (node: ts.Node): void => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === hookName
      ) {
        const parent = node.parent;

        if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
          roots.add(parent.name.text);
        }

        if (ts.isPropertyAssignment(parent) && ts.isIdentifier(parent.name)) {
          roots.add(parent.name.text);
        }

        if (ts.isJsxAttribute(parent) && ts.isIdentifier(parent.name)) {
          roots.add(parent.name.text);
        }
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
  }

  return roots;
}

function countSymbolReferences(
  languageService: ts.LanguageService,
  node: ts.Identifier,
  sourceFile: ts.SourceFile
): number {
  const position = node.getStart(sourceFile) + 1;
  const references = languageService.findReferences(
    sourceFile.fileName,
    position
  );

  if (!references) {
    return 0;
  }

  let count = 0;
  for (const entry of references) {
    count += entry.references.length;
  }

  return count;
}

function createLanguageServiceHost(
  program: ts.Program
): ts.LanguageServiceHost {
  return {
    getScriptFileNames: () => program.getRootFileNames(),
    getScriptVersion: () => '0',
    getScriptSnapshot: (fileName) => {
      const source = program.getSourceFile(fileName);
      return source
        ? ts.ScriptSnapshot.fromString(source.getFullText())
        : undefined;
    },
    getCurrentDirectory: () => repoRoot,
    getCompilationSettings: () => program.getCompilerOptions(),
    getDefaultLibFileName: (options) => ts.getDefaultLibFilePath(options),
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isPropertyUsedInProject(
  propertyName: string,
  hookName: string,
  roots: Set<string>,
  fileSources: Map<string, string>
): boolean {
  const inlineAccess = new RegExp(
    `\\b${escapeRegex(hookName)}\\(\\)(?:\\?\\.|\\.)${escapeRegex(propertyName)}\\b`
  );
  const destructureFromCall = new RegExp(
    `\\{[^}]*\\b${escapeRegex(propertyName)}\\b[^}]*\\}\\s*=\\s*${escapeRegex(hookName)}\\(\\)`
  );

  for (const source of fileSources.values()) {
    if (inlineAccess.test(source)) {
      return true;
    }

    if (destructureFromCall.test(source)) {
      return true;
    }

    for (const root of roots) {
      const dotAccess = new RegExp(
        `\\b${escapeRegex(root)}(?:\\?\\.|\\.)${escapeRegex(propertyName)}\\b`
      );
      if (dotAccess.test(source)) {
        return true;
      }

      const destructureFromRoot = new RegExp(
        `\\{[^}]*\\b${escapeRegex(propertyName)}\\b[^}]*\\}\\s*=\\s*${escapeRegex(root)}\\b`
      );
      if (destructureFromRoot.test(source)) {
        return true;
      }
    }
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
      if (!ts.isFunctionDeclaration(statement) || !statement.name) {
        continue;
      }

      if (
        statement.modifiers?.some(
          (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword
        )
      ) {
        continue;
      }

      const referenceCount = countSymbolReferences(
        languageService,
        statement.name,
        sourceFile
      );

      if (referenceCount <= 1) {
        unused.push({
          file: formatRelative(sourceFile.fileName),
          name: statement.name.text,
          line: getLineNumber(sourceFile, statement.name)
        });
      }
    }
  }

  return unused.sort(
    (left, right) =>
      left.file.localeCompare(right.file) ||
      left.line - right.line ||
      left.name.localeCompare(right.name)
  );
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
        !isUseHookName(statement.name.text)
      ) {
        continue;
      }

      if (
        !statement.modifiers?.some(
          (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword
        )
      ) {
        continue;
      }

      const hookName = statement.name.text;
      const properties = collectHookReturnProperties(statement, checker);
      if (properties.length === 0) {
        continue;
      }

      const roots = collectHookCallRoots(program, hookName);

      for (const [typeName, mappedHookName] of hookTypeToHookFn) {
        if (mappedHookName !== hookName) {
          continue;
        }
        const typeRoots = consumersByHookType.get(typeName);
        if (typeRoots) {
          for (const root of typeRoots) {
            roots.add(root);
          }
        }
      }

      for (const propertyName of properties) {
        if (
          isPropertyUsedInProject(propertyName, hookName, roots, fileSources)
        ) {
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

function applyLimit<T>(items: T[], limit: number | null): T[] {
  if (!limit) {
    return items;
  }
  return items.slice(0, limit);
}

async function countHookFiles(): Promise<number> {
  const glob = new Bun.Glob('src/hooks/**/*.{ts,tsx}');
  let count = 0;
  for await (const _file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    count += 1;
  }
  return count;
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
    const languageService = ts.createLanguageService(
      createLanguageServiceHost(program),
      ts.createDocumentRegistry()
    );
    unusedLocalFunctions = findUnusedLocalFunctions(
      languageService,
      hookFiles
    );
  }

  if (options.checkReturnProperties) {
    const fileSources = new Map<string, string>();
    for (const sourceFile of program.getSourceFiles()) {
      if (sourceFile.isDeclarationFile) {
        continue;
      }
      fileSources.set(
        sourceFile.fileName,
        stripCommentsForScan(sourceFile.getFullText())
      );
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
      if (ch === stringChar) {
        stringChar = null;
      }
      i += 1;
      continue;
    }

    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (
        i < source.length &&
        !(source[i] === '*' && source[i + 1] === '/')
      ) {
        if (source[i] === '\n') {
          result += '\n';
        }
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
    if (
      options.limit &&
      report.unusedExportCount > report.unusedExports.length
    ) {
      console.log(
        `    ... ${report.unusedExportCount - report.unusedExports.length} more exports`
      );
    }
    console.log();
  }

  if (report.unusedLocalFunctions.length > 0) {
    console.log('Unused module-level functions in hook files:');
    for (const item of report.unusedLocalFunctions) {
      console.log(`  - ${item.file}:${item.line} ${item.name}()`);
    }
    if (
      options.limit &&
      report.unusedLocalFunctionCount > report.unusedLocalFunctions.length
    ) {
      console.log(
        `  ... ${report.unusedLocalFunctionCount - report.unusedLocalFunctions.length} more local functions`
      );
    }
    console.log();
  }

  if (report.unusedReturnProperties.length > 0) {
    console.log('Unused return properties from hooks:');
    for (const item of report.unusedReturnProperties) {
      console.log(
        `  - ${item.file}:${item.line} ${item.hookName}().${item.propertyName}`
      );
    }
    if (
      options.limit &&
      report.unusedReturnPropertyCount > report.unusedReturnProperties.length
    ) {
      console.log(
        `  ... ${report.unusedReturnPropertyCount - report.unusedReturnProperties.length} more return properties`
      );
    }
    console.log();
  }

  if (!options.verbose) {
    console.log(
      'Run with --verbose for full output, --include-types for unused type/interface exports, --return-properties or --local-functions for deeper analysis, or --json for machine-readable output.'
    );
  }
}
