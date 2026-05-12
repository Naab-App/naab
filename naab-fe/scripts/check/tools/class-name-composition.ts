import { readFileSync, readdirSync } from 'node:fs';
import { basename, extname, join, relative, resolve } from 'node:path';
import * as ts from 'typescript';
import { COLORS } from '../constants';

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'] as const;
const PROJECT_ROOT = resolve('.');
const MAX_ROWS = 40;
const reportOnly = process.argv.includes('--report-only');

interface Violation {
  file: string;
  line: number;
  column: number;
  expression: string;
  reason: string;
}

function toPosix(path: string): string {
  return path.replaceAll('\\', '/');
}

function formatRelative(path: string): string {
  return toPosix(relative('.', path));
}

function isSourceFile(filePath: string): boolean {
  const extension = extname(filePath);

  if (
    !SOURCE_EXTENSIONS.includes(extension as (typeof SOURCE_EXTENSIONS)[number])
  ) {
    return false;
  }

  const name = basename(filePath);

  return !name.endsWith('.d.ts');
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${formatRelative(filePath)}/`;

  return [
    '/node_modules/',
    '/dist/',
    '/.git/',
    '/.turbo/',
    '/coverage/',
    '/routeTree.gen.',
    '/convex/_generated/',
    '/@types/generated/'
  ].some((segment) => normalized.includes(segment));
}

function walkSourceFiles(rootDir: string): string[] {
  const files: string[] = [];

  function walk(dirPath: string) {
    for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
      const entryPath = join(dirPath, entry.name);

      if (isIgnoredPath(entryPath)) {
        continue;
      }

      if (entry.isDirectory()) {
        walk(entryPath);
        continue;
      }

      if (isSourceFile(entryPath)) {
        files.push(resolve(entryPath));
      }
    }
  }

  walk(rootDir);

  return files.sort();
}

function getScriptKind(filePath: string): ts.ScriptKind {
  switch (extname(filePath)) {
    case '.js':
      return ts.ScriptKind.JS;
    case '.jsx':
      return ts.ScriptKind.JSX;
    case '.tsx':
      return ts.ScriptKind.TSX;
    default:
      return ts.ScriptKind.TS;
  }
}

function isStringConcatenation(node: ts.Node): boolean {
  return (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.PlusToken
  );
}

function unwrapExpression(expression: ts.Expression): ts.Expression {
  let current = expression;

  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isTypeAssertionExpression(current) ||
    ts.isNonNullExpression(current) ||
    ts.isSatisfiesExpression(current)
  ) {
    current = current.expression;
  }

  return current;
}

function getClassNameIssue(expression: ts.Expression): string | null {
  const unwrapped = unwrapExpression(expression);

  if (ts.isTemplateExpression(unwrapped)) {
    return 'template literal interpolation in className';
  }

  if (isStringConcatenation(unwrapped)) {
    return 'string concatenation in className';
  }

  let nestedIssue: string | null = null;

  unwrapped.forEachChild((child) => {
    if (nestedIssue || !ts.isExpression(child)) {
      return;
    }

    nestedIssue = getClassNameIssue(child);
  });

  return nestedIssue;
}

function checkFile(filePath: string): Violation[] {
  const content = readFileSync(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    getScriptKind(filePath)
  );
  const violations: Violation[] = [];

  function visit(node: ts.Node) {
    if (
      ts.isJsxAttribute(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'className' &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression
    ) {
      const issue = getClassNameIssue(node.initializer.expression);

      if (issue) {
        const { line, character } = sourceFile.getLineAndCharacterOfPosition(
          node.name.getStart(sourceFile)
        );

        violations.push({
          file: filePath,
          line: line + 1,
          column: character + 1,
          expression: node.initializer.expression
            .getText(sourceFile)
            .replace(/\s+/g, ' ')
            .trim(),
          reason: issue
        });
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  return violations;
}

console.warn(
  `\n${COLORS.bold}Running className composition checks...${COLORS.reset}\n`
);

const start = performance.now();
const files = walkSourceFiles(PROJECT_ROOT);
const violations = files.flatMap(checkFile).sort((left, right) => {
  const fileOrder = left.file.localeCompare(right.file);

  return fileOrder || left.line - right.line || left.column - right.column;
});
const duration = Math.round(performance.now() - start);

if (violations.length === 0) {
  console.warn(
    `  ${COLORS.green}OK${COLORS.reset} ${files.length} files avoid className template interpolation and concatenation ${COLORS.dim}${duration}ms${COLORS.reset}`
  );
  process.exit(0);
}

console.warn(
  `  ${COLORS.red}ERR${COLORS.reset} ${violations.length} className composition ${violations.length === 1 ? 'violation' : 'violations'} found ${COLORS.dim}${duration}ms${COLORS.reset}`
);
console.warn();
console.warn(
  `  Pass static classes, variables, and conditionals as separate ${COLORS.cyan}cn(...)${COLORS.reset} inputs instead of template literals or string concatenation.`
);
console.warn();

for (const violation of violations.slice(0, MAX_ROWS)) {
  console.warn(
    `    ${COLORS.red}${formatRelative(violation.file)}:${violation.line}:${violation.column}${COLORS.reset} ${violation.reason}`
  );
  console.warn(`      ${COLORS.dim}${violation.expression}${COLORS.reset}`);
}

if (violations.length > MAX_ROWS) {
  console.warn(
    `    ${COLORS.dim}... and ${violations.length - MAX_ROWS} more${COLORS.reset}`
  );
}

if (reportOnly) {
  console.warn();
  console.warn(
    'Report-only mode: className composition violations do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
