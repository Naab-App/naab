import { dirname, relative, resolve } from 'node:path';
import * as ts from 'typescript';

const ALWAYS_USED_PATTERNS: RegExp[] = [
  /\/main\.tsx$/,
  /\/server\.ts$/,
  /\/routeTree\.gen\.ts$/,
  /\/vite-env\.d\.ts$/,
  /\.config\.(?:ts|js|mjs|cjs)$/,
  /\/eslint\.config\.(?:js|ts|mjs|cjs)$/,
  /\/prettier\.config\.(?:js|ts|mjs|cjs)$/,
  /\/scripts\/[^/]+\.(?:ts|js|mjs)$/
];

const TEST_PATTERNS: RegExp[] = [
  /\.test\.(?:ts|tsx|js|jsx)$/,
  /\.spec\.(?:ts|tsx|js|jsx)$/
];

export type UnusedExportKind =
  | 'function'
  | 'const'
  | 'let'
  | 'var'
  | 'class'
  | 'interface'
  | 'type'
  | 'enum'
  | 'namespace'
  | 'default'
  | 'reexport-namespace';

export interface UnusedExportEntry {
  file: string;
  name: string;
  kind: UnusedExportKind;
  line: number;
}

export interface AnalyzeUnusedExportsOptions {
  excludeTests?: boolean;
  filterKinds?: Set<UnusedExportKind> | null;
  filterPath?: string | null;
}

export interface AnalyzeUnusedExportsResult {
  repoRoot: string;
  totalFiles: number;
  totalExports: number;
  unused: UnusedExportEntry[];
  byKind: Record<string, number>;
}

export function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

export function isAlwaysUsedFile(filePath: string): boolean {
  const posix = toPosix(filePath);
  return ALWAYS_USED_PATTERNS.some((pattern) => pattern.test(posix));
}

function isTestFile(filePath: string): boolean {
  return TEST_PATTERNS.some((pattern) => pattern.test(toPosix(filePath)));
}

function loadProgram(repoRoot: string): ts.Program {
  const configPath = ts.findConfigFile(
    repoRoot,
    ts.sys.fileExists,
    'tsconfig.json'
  );
  if (!configPath) {
    throw new Error('tsconfig.json not found.');
  }

  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  if (configFile.error) {
    throw new Error(
      `Failed to read tsconfig.json: ${ts.flattenDiagnosticMessageText(
        configFile.error.messageText,
        '\n'
      )}`
    );
  }

  const parsed = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    dirname(configPath)
  );

  return ts.createProgram({
    rootNames: parsed.fileNames,
    options: parsed.options
  });
}

function isWorkspaceSourceFile(fileName: string, repoRoot: string): boolean {
  const posixFileName = toPosix(resolve(fileName));
  const posixRepoRoot = toPosix(repoRoot);

  return (
    posixFileName.startsWith(posixRepoRoot) &&
    !posixFileName.includes('/node_modules/')
  );
}

function isAnalyzedSourceFile(
  sf: ts.SourceFile,
  repoRoot: string,
  options: AnalyzeUnusedExportsOptions
): boolean {
  if (sf.isDeclarationFile) return false;
  if (!isWorkspaceSourceFile(sf.fileName, repoRoot)) return false;
  if (options.excludeTests && isTestFile(sf.fileName)) return false;
  return true;
}

function resolveAlias(symbol: ts.Symbol, checker: ts.TypeChecker): ts.Symbol {
  let current = symbol;
  const seen = new Set<ts.Symbol>();

  while (current.flags & ts.SymbolFlags.Alias && !seen.has(current)) {
    seen.add(current);

    try {
      const next = checker.getAliasedSymbol(current);
      if (!next || next === current) break;
      current = next;
    } catch {
      break;
    }
  }

  return current;
}

function isInsideReExportClause(node: ts.Node): boolean {
  let parent: ts.Node | undefined = node.parent;

  while (parent) {
    if (ts.isExportSpecifier(parent) || ts.isExportDeclaration(parent)) {
      return true;
    }
    if (ts.isSourceFile(parent)) {
      return false;
    }
    parent = parent.parent;
  }

  return false;
}

function isDeclarationName(id: ts.Identifier): boolean {
  const parent = id.parent;
  if (!parent) return false;

  if (
    ts.isImportSpecifier(parent) ||
    ts.isImportClause(parent) ||
    ts.isNamespaceImport(parent)
  ) {
    return false;
  }

  if (ts.isShorthandPropertyAssignment(parent)) {
    return false;
  }

  const named = parent as { name?: ts.Node; propertyName?: ts.Node };

  if (named.name === id) return true;
  if (named.propertyName === id) return true;
  if (ts.isParameter(parent) && parent.name === id) return true;
  if (ts.isTypeParameterDeclaration(parent) && parent.name === id) return true;

  return false;
}

function isPropertyName(id: ts.Identifier): boolean {
  const parent = id.parent;
  if (!parent) return false;

  if (ts.isPropertyAccessExpression(parent) && parent.name === id) return true;
  if (ts.isQualifiedName(parent) && parent.right === id) return true;
  if (ts.isPropertyAssignment(parent) && parent.name === id) return true;

  return false;
}

function collectUsedSymbols(
  program: ts.Program,
  checker: ts.TypeChecker,
  repoRoot: string,
  options: AnalyzeUnusedExportsOptions
): Set<ts.Symbol> {
  const used = new Set<ts.Symbol>();

  function add(symbol: ts.Symbol): void {
    if (!used.has(symbol)) {
      used.add(symbol);
    }

    const resolved = resolveAlias(symbol, checker);
    if (!used.has(resolved)) {
      used.add(resolved);
    }
  }

  for (const sf of program.getSourceFiles()) {
    if (!isAnalyzedSourceFile(sf, repoRoot, options)) continue;

    const visit = (node: ts.Node): void => {
      if (ts.isIdentifier(node)) {
        if (
          !isDeclarationName(node) &&
          !isPropertyName(node) &&
          !isInsideReExportClause(node)
        ) {
          const symbol = checker.getSymbolAtLocation(node);
          if (symbol) {
            add(symbol);
          }
        }
      }

      ts.forEachChild(node, visit);
    };

    ts.forEachChild(sf, visit);
  }

  for (const sf of program.getSourceFiles()) {
    if (!isAnalyzedSourceFile(sf, repoRoot, options)) continue;
    if (!isAlwaysUsedFile(sf.fileName)) continue;

    const moduleSymbol = checker.getSymbolAtLocation(sf);
    if (!moduleSymbol) continue;

    for (const exportedSymbol of checker.getExportsOfModule(moduleSymbol)) {
      add(exportedSymbol);
    }
  }

  return used;
}

function findOwningStatement(decl: ts.Declaration): ts.Statement | null {
  let node: ts.Node = decl;

  while (node.parent && !ts.isSourceFile(node.parent)) {
    node = node.parent;
  }

  return ts.isStatement(node) ? node : null;
}

function getVariableKind(
  decl: ts.Declaration | undefined
): Extract<UnusedExportKind, 'const' | 'let' | 'var'> | null {
  if (!decl || !ts.isVariableDeclaration(decl)) return null;

  const declarationList = decl.parent;
  if (!ts.isVariableDeclarationList(declarationList)) return null;

  if (declarationList.flags & ts.NodeFlags.Const) return 'const';
  if (declarationList.flags & ts.NodeFlags.Let) return 'let';

  return 'var';
}

function getKindFromSymbol(symbol: ts.Symbol): UnusedExportKind | null {
  const declaration =
    symbol.valueDeclaration ?? symbol.getDeclarations()?.[0] ?? undefined;

  if (declaration) {
    if (ts.isFunctionDeclaration(declaration)) return 'function';
    if (ts.isClassDeclaration(declaration)) return 'class';
    if (ts.isInterfaceDeclaration(declaration)) return 'interface';
    if (ts.isTypeAliasDeclaration(declaration)) return 'type';
    if (ts.isEnumDeclaration(declaration)) return 'enum';
    if (ts.isModuleDeclaration(declaration)) return 'namespace';
    if (ts.isExportAssignment(declaration) && !declaration.isExportEquals) {
      return 'default';
    }

    const variableKind = getVariableKind(declaration);
    if (variableKind) return variableKind;
  }

  if (symbol.flags & ts.SymbolFlags.Function) return 'function';
  if (symbol.flags & ts.SymbolFlags.Class) return 'class';
  if (symbol.flags & ts.SymbolFlags.Interface) return 'interface';
  if (symbol.flags & ts.SymbolFlags.TypeAlias) return 'type';
  if (symbol.flags & ts.SymbolFlags.Enum) return 'enum';
  if (symbol.flags & ts.SymbolFlags.ValueModule) return 'namespace';
  if (symbol.flags & ts.SymbolFlags.FunctionScopedVariable) return 'var';
  if (symbol.flags & ts.SymbolFlags.BlockScopedVariable) return 'const';

  return null;
}

function classifyExportKind(
  exportSymbol: ts.Symbol,
  resolvedSymbol: ts.Symbol,
  statement: ts.Statement
): UnusedExportKind {
  const exportClause = ts.isExportDeclaration(statement)
    ? statement.exportClause
    : undefined;

  if (ts.isExportAssignment(statement) && !statement.isExportEquals) {
    return 'default';
  }

  if (
    ts.isExportDeclaration(statement) &&
    exportClause &&
    ts.isNamespaceExport(exportClause)
  ) {
    return 'reexport-namespace';
  }

  if (
    ts.isExportDeclaration(statement) &&
    (statement.isTypeOnly ||
      (exportClause &&
        ts.isNamedExports(exportClause) &&
        exportClause.elements.every((element) => element.isTypeOnly)))
  ) {
    return 'type';
  }

  return (
    getKindFromSymbol(resolvedSymbol) ??
    getKindFromSymbol(exportSymbol) ??
    'const'
  );
}

function matchesPathFilter(filePath: string, repoRoot: string, filterPath: string): boolean {
  const absolutePath = toPosix(filePath);
  const relativePath = toPosix(relative(repoRoot, filePath));

  return (
    absolutePath.includes(filterPath) || relativePath.includes(filterPath)
  );
}

export function analyzeUnusedExports(
  options: AnalyzeUnusedExportsOptions = {}
): AnalyzeUnusedExportsResult {
  const repoRoot = resolve('.');
  const program = loadProgram(repoRoot);
  const checker = program.getTypeChecker();
  const usedSymbols = collectUsedSymbols(program, checker, repoRoot, options);

  const unused: UnusedExportEntry[] = [];
  const seenEntries = new Set<string>();
  let totalFiles = 0;
  let totalExports = 0;

  for (const sf of program.getSourceFiles()) {
    if (!isAnalyzedSourceFile(sf, repoRoot, options)) continue;

    totalFiles += 1;

    const moduleSymbol = checker.getSymbolAtLocation(sf);
    if (!moduleSymbol) continue;

    const exports = checker.getExportsOfModule(moduleSymbol);
    totalExports += exports.length;

    if (isAlwaysUsedFile(sf.fileName)) continue;

    for (const exportSymbol of exports) {
      const resolvedSymbol = resolveAlias(exportSymbol, checker);

      if (usedSymbols.has(exportSymbol) || usedSymbols.has(resolvedSymbol)) {
        continue;
      }

      const declaration = (exportSymbol.getDeclarations() ?? []).find(
        (candidate) => candidate.getSourceFile() === sf
      );
      if (!declaration) continue;

      const statement = findOwningStatement(declaration);
      if (!statement) continue;

      const kind = classifyExportKind(exportSymbol, resolvedSymbol, statement);
      if (options.filterKinds && !options.filterKinds.has(kind)) continue;
      if (options.filterPath && !matchesPathFilter(sf.fileName, repoRoot, options.filterPath)) {
        continue;
      }

      const line =
        sf.getLineAndCharacterOfPosition(statement.getStart(sf)).line + 1;
      const entryKey = `${sf.fileName}:${exportSymbol.getName()}:${line}`;
      if (seenEntries.has(entryKey)) continue;

      seenEntries.add(entryKey);
      unused.push({
        file: sf.fileName,
        name: exportSymbol.getName(),
        kind,
        line
      });
    }
  }

  unused.sort((left, right) => {
    const fileComparison = left.file.localeCompare(right.file);
    if (fileComparison !== 0) return fileComparison;

    return left.line - right.line;
  });

  const byKind: Record<string, number> = {};
  for (const item of unused) {
    byKind[item.kind] = (byKind[item.kind] ?? 0) + 1;
  }

  return {
    repoRoot: toPosix(repoRoot),
    totalFiles,
    totalExports,
    unused,
    byKind
  };
}
