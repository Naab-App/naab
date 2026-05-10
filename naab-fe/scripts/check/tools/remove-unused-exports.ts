import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import * as ts from 'typescript';

interface CliOptions {
  apply: boolean;
  verify: boolean;
  fix: boolean;
}

function parseCliArgs(argv: string[]): CliOptions {
  return {
    apply: !argv.includes('--dry-run'),
    verify: !argv.includes('--no-verify'),
    fix: !argv.includes('--no-fix')
  };
}

const repoRoot = resolve('.');

function findNodeModulesDir(startDir = repoRoot) {
  let dir = startDir;

  while (true) {
    const candidate = join(dir, 'node_modules');
    if (existsSync(candidate)) {
      return candidate;
    }

    const parent = dirname(dir);
    if (parent === dir) {
      return candidate;
    }

    dir = parent;
  }
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

const ALWAYS_USED_PATTERNS: RegExp[] = [
  /\/main\.tsx$/,
  /\/server\.ts$/,
  /\/routeTree\.gen\.ts$/,
  /\/vite-env\.d\.ts$/,
  /\.config\.(?:ts|js|mjs|cjs)$/,
  /\/eslint\.config\.(?:js|ts|mjs|cjs)$/,
  /\/prettier\.config\.(?:js|ts|mjs|cjs)$/,
  /\/scripts\/.*\.(?:ts|tsx|js|jsx|mjs|cjs)$/
];

function isAlwaysUsedFile(filePath: string): boolean {
  const posix = toPosix(filePath);
  return ALWAYS_USED_PATTERNS.some((pattern) => pattern.test(posix));
}

function isInternalSourceFile(sf: ts.SourceFile): boolean {
  if (sf.isDeclarationFile) return false;
  const path = toPosix(sf.fileName);
  if (!path.startsWith(toPosix(repoRoot))) return false;
  if (path.includes('/node_modules/')) return false;
  return true;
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
      'Failed to read tsconfig.json:',
      configFile.error.messageText
    );
    process.exit(1);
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
  // True if `node` sits inside an `export { ... }` or `export { ... } from '...'`
  // The whole point: re-exports must NOT be treated as a "use" of the local symbol.
  let p: ts.Node | undefined = node.parent;
  while (p) {
    if (ts.isExportSpecifier(p)) return true;
    if (ts.isExportDeclaration(p)) return true;
    if (ts.isSourceFile(p)) return false;
    p = p.parent;
  }
  return false;
}

function isDeclarationName(id: ts.Identifier): boolean {
  const parent = id.parent;
  if (!parent) return false;
  // Identifiers inside import clauses/specifiers/namespace imports DO reference
  // an imported symbol — keep them so they count as uses of the source export.
  if (
    ts.isImportSpecifier(parent) ||
    ts.isImportClause(parent) ||
    ts.isNamespaceImport(parent)
  ) {
    return false;
  }
  // `{ foo }` shorthand property is both a name AND a reference to `foo`
  if (ts.isShorthandPropertyAssignment(parent)) return false;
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
  // `obj.id` — the right-hand identifier is a property access, not a free reference
  if (ts.isPropertyAccessExpression(parent) && parent.name === id) return true;
  // `Type.id` in type positions
  if (ts.isQualifiedName(parent) && parent.right === id) return true;
  // `{ id: value }` property assignment key
  if (ts.isPropertyAssignment(parent) && parent.name === id) return true;
  // `{ id }` shorthand — this IS a reference, not just a property name
  return false;
}

function collectUsedSymbols(
  program: ts.Program,
  checker: ts.TypeChecker
): Set<ts.Symbol> {
  const used = new Set<ts.Symbol>();

  function add(symbol: ts.Symbol): void {
    if (used.has(symbol)) return;
    used.add(symbol);
    const resolved = resolveAlias(symbol, checker);
    if (resolved !== symbol) used.add(resolved);
  }

  for (const sf of program.getSourceFiles()) {
    if (!isInternalSourceFile(sf)) continue;

    const visit = (node: ts.Node): void => {
      if (ts.isIdentifier(node)) {
        if (
          !isDeclarationName(node) &&
          !isPropertyName(node) &&
          !isInsideReExportClause(node)
        ) {
          const symbol = checker.getSymbolAtLocation(node);
          if (symbol) add(symbol);
        }
      }
      ts.forEachChild(node, visit);
    };

    ts.forEachChild(sf, visit);
  }

  // Always-used files: every symbol exported from those files is considered used
  for (const sf of program.getSourceFiles()) {
    if (!isInternalSourceFile(sf)) continue;
    if (!isAlwaysUsedFile(sf.fileName)) continue;
    const moduleSymbol = checker.getSymbolAtLocation(sf);
    if (!moduleSymbol) continue;
    for (const exp of checker.getExportsOfModule(moduleSymbol)) {
      add(exp);
    }
  }

  return used;
}

interface Removal {
  start: number;
  end: number;
  replacement: string;
}

function expandToLineBoundaries(
  source: string,
  start: number,
  end: number
): { start: number; end: number } {
  let s = start;
  while (s > 0 && source[s - 1] !== '\n' && /[ \t]/.test(source[s - 1])) {
    s -= 1;
  }
  let e = end;
  if (e < source.length && source[e] === '\r') e += 1;
  if (e < source.length && source[e] === '\n') e += 1;
  return { start: s, end: e };
}

function findExportModifier(
  node: ts.Node,
  sf: ts.SourceFile
): { start: number; end: number } | null {
  const modifiers = (node as { modifiers?: ts.NodeArray<ts.ModifierLike> })
    .modifiers;
  if (!modifiers) return null;
  const exportMod = modifiers.find(
    (m) => m.kind === ts.SyntaxKind.ExportKeyword
  );
  if (!exportMod) return null;
  const fullText = sf.getFullText();
  const start = exportMod.getStart(sf);
  let end = exportMod.getEnd();
  while (
    end < fullText.length &&
    (fullText[end] === ' ' || fullText[end] === '\t')
  ) {
    end += 1;
  }
  return { start, end };
}

function getStartIncludingJsDoc(node: ts.Node, sf: ts.SourceFile): number {
  return node.getStart(sf, true);
}

function rebuildVariableStatement(
  stmt: ts.VariableStatement,
  usedDecls: ts.VariableDeclaration[],
  sf: ts.SourceFile
): string {
  const flags = stmt.declarationList.flags;
  const keyword =
    flags & ts.NodeFlags.Const
      ? 'const'
      : flags & ts.NodeFlags.Let
        ? 'let'
        : 'var';
  return `export ${keyword} ${usedDecls.map((d) => d.getText(sf)).join(', ')};`;
}

function rebuildNamedExports(
  stmt: ts.ExportDeclaration,
  usedElements: ts.ExportSpecifier[],
  sf: ts.SourceFile
): string {
  const isTypeOnly = stmt.isTypeOnly;
  const elementsText = usedElements.map((e) => e.getText(sf)).join(', ');
  const fromClause = stmt.moduleSpecifier
    ? ` from ${stmt.moduleSpecifier.getText(sf)}`
    : '';
  return `export ${isTypeOnly ? 'type ' : ''}{ ${elementsText} }${fromClause};`;
}

interface FilePlan {
  sf: ts.SourceFile;
  unusedNamesByStmt: Map<ts.Statement, Set<string>>;
}

function buildFilePlans(
  program: ts.Program,
  checker: ts.TypeChecker,
  used: Set<ts.Symbol>
): Map<string, FilePlan> {
  const plans = new Map<string, FilePlan>();

  for (const sf of program.getSourceFiles()) {
    if (!isInternalSourceFile(sf)) continue;
    if (isAlwaysUsedFile(sf.fileName)) continue;

    const moduleSymbol = checker.getSymbolAtLocation(sf);
    if (!moduleSymbol) continue;

    const exports = checker.getExportsOfModule(moduleSymbol);
    if (exports.length === 0) continue;

    const unusedNamesByStmt = new Map<ts.Statement, Set<string>>();

    for (const exportSymbol of exports) {
      const resolved = resolveAlias(exportSymbol, checker);
      if (used.has(exportSymbol) || used.has(resolved)) continue;

      const declarations = exportSymbol.getDeclarations() ?? [];
      for (const decl of declarations) {
        if (decl.getSourceFile() !== sf) continue;
        const stmt = findOwningStatement(decl);
        if (!stmt) continue;
        const set = unusedNamesByStmt.get(stmt) ?? new Set<string>();
        set.add(exportSymbol.getName());
        unusedNamesByStmt.set(stmt, set);
      }
    }

    if (unusedNamesByStmt.size > 0) {
      plans.set(sf.fileName, { sf, unusedNamesByStmt });
    }
  }

  return plans;
}

function findOwningStatement(decl: ts.Declaration): ts.Statement | null {
  let node: ts.Node = decl;
  while (node && !ts.isSourceFile(node.parent)) {
    node = node.parent;
  }
  if (node && ts.isStatement(node)) return node;
  return null;
}

function applyPlanToFile(plan: FilePlan): {
  newSource: string;
  removed: number;
} {
  const { sf, unusedNamesByStmt } = plan;
  const source = sf.getFullText();
  const removals: Removal[] = [];
  let removed = 0;

  for (const stmt of sf.statements) {
    const unusedNames = unusedNamesByStmt.get(stmt);
    if (!unusedNames || unusedNames.size === 0) continue;

    if (
      ts.isFunctionDeclaration(stmt) ||
      ts.isClassDeclaration(stmt) ||
      ts.isInterfaceDeclaration(stmt) ||
      ts.isTypeAliasDeclaration(stmt) ||
      ts.isEnumDeclaration(stmt) ||
      ts.isModuleDeclaration(stmt)
    ) {
      if (
        stmt.name &&
        ts.isIdentifier(stmt.name) &&
        unusedNames.has(stmt.name.text)
      ) {
        const expanded = expandToLineBoundaries(
          source,
          getStartIncludingJsDoc(stmt, sf),
          stmt.getEnd()
        );
        removals.push({
          start: expanded.start,
          end: expanded.end,
          replacement: ''
        });
        removed += 1;
      }
      continue;
    }

    if (ts.isVariableStatement(stmt)) {
      const decls = stmt.declarationList.declarations;
      const usedDecls: ts.VariableDeclaration[] = [];
      let stmtRemoved = 0;
      for (const d of decls) {
        if (ts.isIdentifier(d.name) && unusedNames.has(d.name.text)) {
          stmtRemoved += 1;
        } else {
          usedDecls.push(d);
        }
      }
      if (stmtRemoved === 0) continue;

      if (usedDecls.length === 0) {
        const expanded = expandToLineBoundaries(
          source,
          getStartIncludingJsDoc(stmt, sf),
          stmt.getEnd()
        );
        removals.push({
          start: expanded.start,
          end: expanded.end,
          replacement: ''
        });
      } else {
        const newText = rebuildVariableStatement(stmt, usedDecls, sf);
        removals.push({
          start: stmt.getStart(sf),
          end: stmt.getEnd(),
          replacement: newText
        });
      }
      removed += stmtRemoved;
      continue;
    }

    if (ts.isExportDeclaration(stmt)) {
      if (!stmt.exportClause) continue;

      if (ts.isNamespaceExport(stmt.exportClause)) {
        if (unusedNames.has(stmt.exportClause.name.text)) {
          const expanded = expandToLineBoundaries(
            source,
            getStartIncludingJsDoc(stmt, sf),
            stmt.getEnd()
          );
          removals.push({
            start: expanded.start,
            end: expanded.end,
            replacement: ''
          });
          removed += 1;
        }
        continue;
      }

      if (ts.isNamedExports(stmt.exportClause)) {
        const elements = stmt.exportClause.elements;
        const usedElements: ts.ExportSpecifier[] = [];
        let stmtRemoved = 0;
        for (const el of elements) {
          if (unusedNames.has(el.name.text)) {
            stmtRemoved += 1;
          } else {
            usedElements.push(el);
          }
        }
        if (stmtRemoved === 0) continue;

        if (usedElements.length === 0) {
          const expanded = expandToLineBoundaries(
            source,
            getStartIncludingJsDoc(stmt, sf),
            stmt.getEnd()
          );
          removals.push({
            start: expanded.start,
            end: expanded.end,
            replacement: ''
          });
        } else {
          const newText = rebuildNamedExports(stmt, usedElements, sf);
          removals.push({
            start: stmt.getStart(sf),
            end: stmt.getEnd(),
            replacement: newText
          });
        }
        removed += stmtRemoved;
      }
      continue;
    }

    if (ts.isExportAssignment(stmt) && !stmt.isExportEquals) {
      if (unusedNames.has('default')) {
        const expanded = expandToLineBoundaries(
          source,
          getStartIncludingJsDoc(stmt, sf),
          stmt.getEnd()
        );
        removals.push({
          start: expanded.start,
          end: expanded.end,
          replacement: ''
        });
        removed += 1;
      }
    }
  }

  removals.sort((a, b) => b.start - a.start);
  let result = source;
  for (const r of removals) {
    result = result.slice(0, r.start) + r.replacement + result.slice(r.end);
  }
  result = result.replace(/\n{3,}/g, '\n\n');

  return { newSource: result, removed };
}

const options = parseCliArgs(process.argv.slice(2));

console.log('Loading TypeScript program...');
const program = loadProgram();
const checker = program.getTypeChecker();
console.log(`Loaded ${program.getSourceFiles().length} source files`);

console.log('Collecting used symbols across the program...');
const usedSymbols = collectUsedSymbols(program, checker);
console.log(`Tracked ${usedSymbols.size} used symbols`);

console.log('Planning removals...');
const plans = buildFilePlans(program, checker, usedSymbols);
console.log(`Files with unused exports: ${plans.size}`);

let plannedRemovals = 0;
for (const plan of plans.values()) {
  for (const set of plan.unusedNamesByStmt.values()) {
    plannedRemovals += set.size;
  }
}
console.log(`Total unused export entries to remove: ${plannedRemovals}`);
console.log(`Mode: ${options.apply ? 'WRITE' : 'DRY-RUN'}`);
console.log('');

const backups = new Map<string, string>();
const fileChanges: { path: string; removed: number }[] = [];
let totalRemoved = 0;

for (const [filePath, plan] of plans) {
  const original = readFileSync(filePath, 'utf8');
  const result = applyPlanToFile(plan);
  totalRemoved += result.removed;

  if (result.newSource === original) continue;

  if (options.apply) {
    backups.set(filePath, original);
    writeFileSync(filePath, result.newSource, 'utf8');
  }
  fileChanges.push({ path: filePath, removed: result.removed });
}

console.log(
  `${options.apply ? 'Removed' : 'Would remove'} ${totalRemoved} export entries`
);
console.log(
  `${options.apply ? 'Files modified' : 'Files that would change'}: ${fileChanges.length}`
);
for (const change of fileChanges) {
  console.log(
    `  - ${toPosix(relative(repoRoot, change.path))} (${change.removed})`
  );
}

function rollback(reason: string): never {
  console.error('');
  console.error(reason);
  console.error('Rolling back...');
  for (const [path, original] of backups) {
    writeFileSync(path, original, 'utf8');
  }
  console.error(`Restored ${backups.size} files.`);
  process.exit(1);
}

if (!options.apply) {
  console.log('');
  console.log('Dry-run complete. Re-run without --dry-run to write changes.');
  process.exit(0);
}

if (options.fix && fileChanges.length > 0) {
  console.log('');
  console.log(
    'Running eslint --fix on modified files to clean up unused imports...'
  );
  const filesToFix = fileChanges.map((change) =>
    toPosix(relative(repoRoot, change.path))
  );

  for (const file of filesToFix) {
    const absPath = resolve(repoRoot, file);
    if (!backups.has(absPath)) {
      try {
        backups.set(absPath, readFileSync(absPath, 'utf8'));
      } catch {
        // ignore
      }
    }
  }

  const eslintBin = join(findNodeModulesDir(), '.bin', 'eslint');
  const args = [
    eslintBin,
    '--fix',
    '--no-error-on-unmatched-pattern',
    ...filesToFix
  ];
  const eslint = spawnSync('bun', args, { stdio: 'inherit', cwd: repoRoot });
  if (eslint.status !== 0) {
    console.warn(
      'eslint reported errors after --fix; continuing to tsc verification.'
    );
  }
}

function countTscErrors(label: string): number {
  console.log(`Running tsc (${label})...`);
  const tsc = spawnSync('bun', ['run', 'tsc'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 200 * 1024 * 1024
  });
  const output = `${tsc.stdout ?? ''}${tsc.stderr ?? ''}`;
  const summary = output.match(/Found (\d+) errors? in \d+ files?/);
  if (summary) return Number.parseInt(summary[1], 10);
  if (tsc.status === 0) return 0;
  return output.split('\n').filter((l) => /error TS\d+/.test(l)).length;
}

if (options.verify) {
  console.log('');
  // Delta-based verification: the workspace may have pre-existing tsc errors
  // (mid-refactor states), so we only roll back if our changes ADDED errors.
  const editedSnapshots = new Map<string, string>();
  for (const [path, original] of backups) {
    editedSnapshots.set(path, readFileSync(path, 'utf8'));
    writeFileSync(path, original, 'utf8');
  }
  const baselineErrors = countTscErrors('baseline');
  for (const [path, edited] of editedSnapshots) {
    writeFileSync(path, edited, 'utf8');
  }
  console.log(`Baseline errors: ${baselineErrors}`);

  const afterErrors = countTscErrors('after changes');
  console.log(`Post-change errors: ${afterErrors}`);

  if (afterErrors > baselineErrors) {
    rollback(
      `tsc reported ${afterErrors - baselineErrors} new error(s) after our changes.`
    );
  }
  console.log(
    `No regression introduced (delta: ${afterErrors - baselineErrors}).`
  );
}

console.log('');
console.log('Done.');
console.log(
  `Removed ${totalRemoved} unused exports across ${fileChanges.length} files.`
);
void extname;
