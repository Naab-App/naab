import { resolve } from 'node:path';
import * as ts from 'typescript';
import {
  REPO_ROOT,
  createScriptCommand,
  createWorkspaceProgram,
  formatRelative,
  groupCounts,
  isWorkspaceFile,
  sortCountEntries,
  toPosix,
  type Task
} from './helpers';

type ValueShape =
  | 'shorthand'
  | 'identifier-alias'
  | 'literal'
  | 'other';

type FindingReason =
  | 'spread-consumed'
  | 'leading-comment'
  | 'side-effect-value';

type FindingStatus = 'definite' | 'review' | 'undecidable';

interface UnusedHookReturn {
  file: string;
  hookName: string;
  property: string;
  line: number;
  valueShape: ValueShape;
  hasLeadingComment: boolean;
  hookIsSpreadConsumed: boolean;
}

interface AnalyzeResult {
  scope: string;
  totalHooks: number;
  unused: UnusedHookReturn[];
}

interface CliOptions {
  scope: string;
  json: boolean;
  showLines: boolean;
  verbose: boolean;
  showUndecidable: boolean;
}

interface HookDeclaration {
  file: string;
  name: string;
  body: ts.Block;
}

interface AccessIndex {
  byName: Map<string, Set<string>>;
}

export function buildUnusedHookReturnsTasks(): Task[] {
  return [
    {
      label: 'unused-hook-returns',
      cmd: createScriptCommand('unused-hook-returns.ts'),
      group: 'unused-hook-returns'
    }
  ];
}

function parseCliArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    scope: 'src/hooks/pages/_auth',
    json: argv.includes('--json'),
    showLines: !argv.includes('--no-lines'),
    verbose: argv.includes('--verbose'),
    showUndecidable:
      argv.includes('--show-undecidable') ||
      argv.includes('--show-skipped') ||
      argv.includes('--all')
  };

  for (const arg of argv) {
    if (arg.startsWith('--scope=')) {
      options.scope = arg.slice('--scope='.length);
    }
  }

  return options;
}

function fileMatchesScope(fileName: string, scope: string): boolean {
  return toPosix(fileName).includes(toPosix(scope));
}

function unwrapAsExpression(expression: ts.Expression): ts.Expression {
  let current = expression;

  while (ts.isAsExpression(current) || ts.isParenthesizedExpression(current)) {
    current = current.expression;
  }

  return current;
}

function getReturnedObjectLiteral(
  body: ts.Block
): ts.ObjectLiteralExpression | null {
  for (let index = body.statements.length - 1; index >= 0; index -= 1) {
    const statement = body.statements[index];
    if (!statement || !ts.isReturnStatement(statement) || !statement.expression) {
      continue;
    }

    const inner = unwrapAsExpression(statement.expression);
    return ts.isObjectLiteralExpression(inner) ? inner : null;
  }

  return null;
}

function getPropertyName(prop: ts.ObjectLiteralElementLike): string | null {
  if (
    ts.isPropertyAssignment(prop) ||
    ts.isShorthandPropertyAssignment(prop) ||
    ts.isMethodDeclaration(prop) ||
    ts.isGetAccessorDeclaration(prop) ||
    ts.isSetAccessorDeclaration(prop)
  ) {
    const name = prop.name;
    if (!name) {
      return null;
    }

    if (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) {
      return name.text;
    }
  }

  return null;
}

function classifyValueShape(prop: ts.ObjectLiteralElementLike): ValueShape {
  if (ts.isShorthandPropertyAssignment(prop)) {
    return 'shorthand';
  }

  if (ts.isPropertyAssignment(prop)) {
    const value = unwrapAsExpression(prop.initializer);

    if (ts.isIdentifier(value)) {
      return 'identifier-alias';
    }

    if (
      value.kind === ts.SyntaxKind.NullKeyword ||
      value.kind === ts.SyntaxKind.UndefinedKeyword ||
      value.kind === ts.SyntaxKind.TrueKeyword ||
      value.kind === ts.SyntaxKind.FalseKeyword ||
      ts.isNumericLiteral(value) ||
      ts.isStringLiteralLike(value) ||
      ts.isNoSubstitutionTemplateLiteral(value)
    ) {
      return 'literal';
    }
  }

  return 'other';
}

function isExportedFunctionLike(node: ts.Node): boolean {
  const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;

  return Boolean(
    modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
  );
}

function collectHooksInScope(program: ts.Program, scope: string): HookDeclaration[] {
  const hooks: HookDeclaration[] = [];

  for (const sourceFile of program.getSourceFiles()) {
    if (sourceFile.isDeclarationFile) continue;
    if (!isWorkspaceFile(sourceFile.fileName, REPO_ROOT)) continue;
    if (!fileMatchesScope(sourceFile.fileName, scope)) continue;

    const visit = (node: ts.Node): void => {
      if (
        ts.isFunctionDeclaration(node) &&
        node.name &&
        node.body &&
        node.name.text.startsWith('use') &&
        isExportedFunctionLike(node)
      ) {
        hooks.push({
          file: sourceFile.fileName,
          name: node.name.text,
          body: node.body
        });
      }

      if (ts.isVariableStatement(node) && isExportedFunctionLike(node)) {
        for (const declaration of node.declarationList.declarations) {
          if (
            ts.isIdentifier(declaration.name) &&
            declaration.name.text.startsWith('use') &&
            declaration.initializer
          ) {
            const initializer = unwrapAsExpression(declaration.initializer);
            if (
              (ts.isFunctionExpression(initializer) ||
                ts.isArrowFunction(initializer)) &&
              initializer.body &&
              ts.isBlock(initializer.body)
            ) {
              hooks.push({
                file: sourceFile.fileName,
                name: declaration.name.text,
                body: initializer.body
              });
            }
          }
        }
      }

      ts.forEachChild(node, visit);
    };

    ts.forEachChild(sourceFile, visit);
  }

  return hooks;
}

function recordAccess(index: AccessIndex, name: string, fileName: string): void {
  const existing = index.byName.get(name);
  if (existing) {
    existing.add(fileName);
    return;
  }

  index.byName.set(name, new Set([fileName]));
}

function buildAccessIndex(program: ts.Program): AccessIndex {
  const index: AccessIndex = { byName: new Map() };

  for (const sourceFile of program.getSourceFiles()) {
    if (sourceFile.isDeclarationFile) continue;
    if (!isWorkspaceFile(sourceFile.fileName, REPO_ROOT)) continue;

    const visit = (node: ts.Node): void => {
      if (ts.isPropertyAccessExpression(node)) {
        recordAccess(index, node.name.text, sourceFile.fileName);
      } else if (
        ts.isElementAccessExpression(node) &&
        ts.isStringLiteralLike(node.argumentExpression)
      ) {
        recordAccess(index, node.argumentExpression.text, sourceFile.fileName);
      } else if (ts.isBindingElement(node)) {
        const bound = node.propertyName ?? node.name;
        if (ts.isIdentifier(bound) || ts.isStringLiteralLike(bound)) {
          recordAccess(index, bound.text, sourceFile.fileName);
        }
      }

      ts.forEachChild(node, visit);
    };

    ts.forEachChild(sourceFile, visit);
  }

  return index;
}

function isAccessedExternally(
  index: AccessIndex,
  name: string,
  hookFile: string
): boolean {
  const files = index.byName.get(name);
  if (!files) {
    return false;
  }

  for (const file of files) {
    if (file !== hookFile) {
      return true;
    }
  }

  return false;
}

function buildSpreadConsumedHookNames(
  program: ts.Program,
  checker: ts.TypeChecker
): Set<string> {
  const consumed = new Set<string>();

  function recordCallTarget(callExpression: ts.CallExpression): void {
    const callee = callExpression.expression;
    if (ts.isIdentifier(callee)) {
      consumed.add(callee.text);
      return;
    }

    if (ts.isPropertyAccessExpression(callee)) {
      consumed.add(callee.name.text);
    }
  }

  function recordIdentifierOrigin(identifier: ts.Identifier): void {
    const symbol = checker.getSymbolAtLocation(identifier);
    if (!symbol) {
      return;
    }

    for (const declaration of symbol.getDeclarations() ?? []) {
      if (ts.isVariableDeclaration(declaration) && declaration.initializer) {
        const initializer = unwrapAsExpression(declaration.initializer);
        if (ts.isCallExpression(initializer)) {
          recordCallTarget(initializer);
        }
      }
    }

    const type = checker.getTypeAtLocation(identifier);
    const aliasSymbol = type.aliasSymbol;
    if (!aliasSymbol) {
      return;
    }

    for (const aliasDeclaration of aliasSymbol.getDeclarations() ?? []) {
      if (!ts.isTypeAliasDeclaration(aliasDeclaration)) {
        continue;
      }

      const aliasType = aliasDeclaration.type;
      if (
        !ts.isTypeReferenceNode(aliasType) ||
        !ts.isIdentifier(aliasType.typeName) ||
        aliasType.typeName.text !== 'ReturnType' ||
        !aliasType.typeArguments?.[0]
      ) {
        continue;
      }

      const argument = aliasType.typeArguments[0];
      if (ts.isTypeQueryNode(argument) && ts.isIdentifier(argument.exprName)) {
        consumed.add(argument.exprName.text);
      }
    }
  }

  for (const sourceFile of program.getSourceFiles()) {
    if (sourceFile.isDeclarationFile) continue;
    if (!isWorkspaceFile(sourceFile.fileName, REPO_ROOT)) continue;

    const visit = (node: ts.Node): void => {
      if (ts.isSpreadAssignment(node) || ts.isJsxSpreadAttribute(node)) {
        const target = unwrapAsExpression(node.expression);
        if (ts.isIdentifier(target)) {
          recordIdentifierOrigin(target);
        } else if (ts.isCallExpression(target)) {
          recordCallTarget(target);
        }
      }

      ts.forEachChild(node, visit);
    };

    ts.forEachChild(sourceFile, visit);
  }

  return consumed;
}

function hasLeadingComment(node: ts.Node, sourceFile: ts.SourceFile): boolean {
  const ranges = ts.getLeadingCommentRanges(sourceFile.text, node.getFullStart());

  return Boolean(ranges && ranges.length > 0);
}

function analyzeUnusedHookReturns(scope: string): AnalyzeResult {
  const program = createWorkspaceProgram(REPO_ROOT);
  const checker = program.getTypeChecker();
  const accessIndex = buildAccessIndex(program);
  const spreadConsumedNames = buildSpreadConsumedHookNames(program, checker);
  const hooks = collectHooksInScope(program, scope);
  const unused: UnusedHookReturn[] = [];

  for (const hook of hooks) {
    const objectLiteral = getReturnedObjectLiteral(hook.body);
    if (!objectLiteral) {
      continue;
    }

    const sourceFile = program.getSourceFile(hook.file);
    if (!sourceFile) {
      continue;
    }

    const hookIsSpreadConsumed = spreadConsumedNames.has(hook.name);

    for (const prop of objectLiteral.properties) {
      const propertyName = getPropertyName(prop);
      if (!propertyName) {
        continue;
      }

      if (isAccessedExternally(accessIndex, propertyName, hook.file)) {
        continue;
      }

      const propertyStart = prop.getStart(sourceFile);
      const line = sourceFile.getLineAndCharacterOfPosition(propertyStart).line + 1;

      unused.push({
        file: hook.file,
        hookName: hook.name,
        property: propertyName,
        line,
        valueShape: classifyValueShape(prop),
        hasLeadingComment: hasLeadingComment(prop, sourceFile),
        hookIsSpreadConsumed
      });
    }
  }

  unused.sort((left, right) => {
    const fileComparison = left.file.localeCompare(right.file);
    if (fileComparison !== 0) {
      return fileComparison;
    }
    if (left.hookName !== right.hookName) {
      return left.hookName.localeCompare(right.hookName);
    }

    return left.line - right.line;
  });

  return {
    scope,
    totalHooks: hooks.length,
    unused
  };
}

function getFindingReason(entry: UnusedHookReturn): FindingReason | null {
  if (entry.hookIsSpreadConsumed) return 'spread-consumed';
  if (entry.hasLeadingComment) return 'leading-comment';
  if (entry.valueShape === 'other') return 'side-effect-value';
  return null;
}

function getFindingStatus(entry: UnusedHookReturn): FindingStatus {
  const reason = getFindingReason(entry);
  if (reason === 'spread-consumed') return 'undecidable';
  if (reason) return 'review';
  return 'definite';
}

function describeEntry(entry: UnusedHookReturn): string {
  const reason = getFindingReason(entry);
  const status = getFindingStatus(entry);
  return reason ? `${status}: ${reason}` : status;
}

function main(): void {
  const options = parseCliArgs(process.argv.slice(2));
  const result = analyzeUnusedHookReturns(options.scope);

  const definite = result.unused.filter(
    (entry) => getFindingStatus(entry) === 'definite'
  );
  const review = result.unused.filter(
    (entry) => getFindingStatus(entry) === 'review'
  );
  const undecidable = result.unused.filter(
    (entry) => getFindingStatus(entry) === 'undecidable'
  );
  const reportable = [...definite, ...review];
  const entriesToShow = options.showUndecidable ? result.unused : reportable;

  if (options.json) {
    console.log(
      JSON.stringify(
        {
          scope: result.scope,
          totalHooks: result.totalHooks,
          counts: {
            total: result.unused.length,
            definite: definite.length,
            review: review.length,
            undecidable: undecidable.length
          },
          unused: result.unused.map((entry) => ({
            file: formatRelative(entry.file),
            hook: entry.hookName,
            property: entry.property,
            line: entry.line,
            valueShape: entry.valueShape,
            hasLeadingComment: entry.hasLeadingComment,
            hookIsSpreadConsumed: entry.hookIsSpreadConsumed,
            status: getFindingStatus(entry),
            reason: getFindingReason(entry)
          }))
        },
        null,
        2
      )
    );

    process.exit(reportable.length > 0 ? 1 : 0);
  }

  console.log(`Scope: ${result.scope}`);
  console.log(`Hooks scanned: ${result.totalHooks}`);
  console.log(
    `Findings: ${reportable.length} (${definite.length} definite, ${review.length} review)` +
      (undecidable.length > 0 ? ` | ${undecidable.length} undecidable` : '')
  );

  if (reportable.length === 0) {
    console.log();
    if (undecidable.length === 0) {
      console.log('No unused hook return properties found.');
    } else {
      console.log('No verifiable unused hook return properties found.');
      if (!options.showUndecidable) {
        console.log(
          `Use "--show-undecidable" to inspect ${undecidable.length} undecidable finding(s).`
        );
      }
    }

    process.exit(0);
  }

  const byStatus = groupCounts(reportable.map((entry) => getFindingStatus(entry)));
  const byShape = groupCounts(reportable.map((entry) => entry.valueShape));
  const findingsByFile = new Map<string, UnusedHookReturn[]>();

  for (const entry of entriesToShow) {
    const existing = findingsByFile.get(entry.file) ?? [];
    existing.push(entry);
    findingsByFile.set(entry.file, existing);
  }

  console.log();
  console.log('By status:');
  for (const [status, count] of sortCountEntries(byStatus.entries())) {
    console.log(`- ${status}: ${count}`);
  }

  console.log();
  console.log('By value shape:');
  for (const [shape, count] of sortCountEntries(byShape.entries())) {
    console.log(`- ${shape}: ${count}`);
  }

  const hotspots = [...findingsByFile.entries()].sort(
    ([leftFile, leftItems], [rightFile, rightItems]) =>
      rightItems.length - leftItems.length || leftFile.localeCompare(rightFile)
  );

  console.log();
  console.log(`Hotspot files (${Math.min(hotspots.length, 12)} of ${hotspots.length}):`);
  for (const [file, items] of hotspots.slice(0, 12)) {
    console.log(`- ${formatRelative(file)}: ${items.length}`);
  }

  if (!options.verbose) {
    console.log();
    console.log(
      'Run "bun scripts/check/unused-hook-returns.ts --verbose" for the full list.'
    );
    if (undecidable.length > 0 && !options.showUndecidable) {
      console.log(
        `Use "--show-undecidable" to inspect ${undecidable.length} undecidable finding(s).`
      );
    }
    process.exit(1);
  }

  console.log();
  let currentFile: string | null = null;
  let currentHook: string | null = null;

  for (const entry of entriesToShow) {
    if (entry.file !== currentFile) {
      currentFile = entry.file;
      currentHook = null;
      console.log(formatRelative(entry.file));
    }

    if (entry.hookName !== currentHook) {
      currentHook = entry.hookName;
      console.log(`  ${entry.hookName}()`);
    }

    const linePart = options.showLines ? ` :${entry.line}` : '';
    console.log(`    - ${entry.property}${linePart} [${describeEntry(entry)}]`);
  }

  process.exit(1);
}

if (import.meta.main) {
  main();
}
