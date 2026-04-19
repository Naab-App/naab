import { readFileSync } from 'node:fs';
import { join, normalize, relative, resolve } from 'node:path';
import ts from 'typescript';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const IGNORED_SEGMENTS = ['/node_modules/', '/dist/', '/.git/'] as const;

interface CliOptions {
  json: boolean;
  minComponents: number;
}

interface ComponentCandidate {
  name: string;
  line: number;
  kind: 'function' | 'variable' | 'class';
}

interface FileMatch {
  file: string;
  components: ComponentCandidate[];
}

function parseCliArgs(argv: string[]): CliOptions {
  const minFlag = argv.find((arg) => arg.startsWith('--min='));
  const parsedMin = minFlag ? Number(minFlag.slice('--min='.length)) : 2;

  return {
    json: argv.includes('--json'),
    minComponents: Number.isInteger(parsedMin) && parsedMin >= 2 ? parsedMin : 2
  };
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

function isPascalCase(name: string): boolean {
  return /^[A-Z][A-Za-z0-9]*$/.test(name);
}

async function listTsxFiles(): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob('src/**/*.tsx');

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    if (!isIgnoredPath(file)) {
      files.push(normalize(join(repoRoot, file)));
    }
  }

  return files.sort();
}

function unwrapExpression(expression: ts.Expression): ts.Expression {
  let current = expression;

  while (true) {
    if (ts.isParenthesizedExpression(current)) {
      current = current.expression;
      continue;
    }

    if (ts.isAsExpression(current) || ts.isSatisfiesExpression(current)) {
      current = current.expression;
      continue;
    }

    if (ts.isNonNullExpression(current)) {
      current = current.expression;
      continue;
    }

    return current;
  }
}

function isJsxLikeNode(node: ts.Node): boolean {
  return (
    ts.isJsxElement(node) ||
    ts.isJsxSelfClosingElement(node) ||
    ts.isJsxFragment(node)
  );
}

function expressionContainsJsx(node: ts.Node | undefined): boolean {
  if (!node) {
    return false;
  }

  if (isJsxLikeNode(node)) {
    return true;
  }

  return ts.forEachChild(node, expressionContainsJsx) ?? false;
}

function functionBodyReturnsJsx(body: ts.ConciseBody | undefined): boolean {
  if (!body) {
    return false;
  }

  if (ts.isBlock(body)) {
    let found = false;

    const visit = (node: ts.Node): void => {
      if (found) {
        return;
      }

      if (
        node !== body &&
        (ts.isFunctionDeclaration(node) ||
          ts.isFunctionExpression(node) ||
          ts.isArrowFunction(node) ||
          ts.isMethodDeclaration(node) ||
          ts.isGetAccessorDeclaration(node) ||
          ts.isSetAccessorDeclaration(node) ||
          ts.isClassDeclaration(node))
      ) {
        return;
      }

      if (
        ts.isReturnStatement(node) &&
        expressionContainsJsx(node.expression)
      ) {
        found = true;
        return;
      }

      ts.forEachChild(node, visit);
    };

    visit(body);
    return found;
  }

  return expressionContainsJsx(body);
}

function extractFunctionLikeFromExpression(
  expression: ts.Expression
): ts.FunctionLikeDeclarationBase | null {
  const unwrapped = unwrapExpression(expression);

  if (ts.isArrowFunction(unwrapped) || ts.isFunctionExpression(unwrapped)) {
    return unwrapped;
  }

  if (ts.isCallExpression(unwrapped)) {
    for (const argument of unwrapped.arguments) {
      const functionLike = extractFunctionLikeFromExpression(argument);
      if (functionLike) {
        return functionLike;
      }
    }
  }

  return null;
}

function classRenderReturnsJsx(node: ts.ClassDeclaration): boolean {
  const hasReactComponentHeritage = node.heritageClauses?.some(
    (clause) =>
      clause.token === ts.SyntaxKind.ExtendsKeyword &&
      clause.types.some((typeNode) => {
        const expression = typeNode.expression;

        if (ts.isPropertyAccessExpression(expression)) {
          return (
            expression.name.text === 'Component' ||
            expression.name.text === 'PureComponent'
          );
        }

        if (ts.isIdentifier(expression)) {
          return (
            expression.text === 'Component' ||
            expression.text === 'PureComponent'
          );
        }

        return false;
      })
  );

  if (!hasReactComponentHeritage) {
    return false;
  }

  for (const member of node.members) {
    if (
      ts.isMethodDeclaration(member) &&
      member.name &&
      ts.isIdentifier(member.name) &&
      member.name.text === 'render' &&
      functionBodyReturnsJsx(member.body)
    ) {
      return true;
    }
  }

  return false;
}

function getLineNumber(sourceFile: ts.SourceFile, node: ts.Node): number {
  return (
    sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
  );
}

function findTopLevelComponents(
  sourceFile: ts.SourceFile
): ComponentCandidate[] {
  const components: ComponentCandidate[] = [];

  for (const statement of sourceFile.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) {
      const name = statement.name.text;

      if (isPascalCase(name) && functionBodyReturnsJsx(statement.body)) {
        components.push({
          name,
          line: getLineNumber(sourceFile, statement.name),
          kind: 'function'
        });
      }
    }

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer) {
          continue;
        }

        const name = declaration.name.text;
        const functionLike = extractFunctionLikeFromExpression(
          declaration.initializer
        );

        if (
          isPascalCase(name) &&
          functionLike &&
          functionBodyReturnsJsx(functionLike.body)
        ) {
          components.push({
            name,
            line: getLineNumber(sourceFile, declaration.name),
            kind: 'variable'
          });
        }
      }
    }

    if (
      ts.isClassDeclaration(statement) &&
      statement.name &&
      isPascalCase(statement.name.text) &&
      classRenderReturnsJsx(statement)
    ) {
      components.push({
        name: statement.name.text,
        line: getLineNumber(sourceFile, statement.name),
        kind: 'class'
      });
    }
  }

  return components;
}

function scanFile(filePath: string): FileMatch | null {
  const content = readFileSync(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const components = findTopLevelComponents(sourceFile);

  if (components.length < options.minComponents) {
    return null;
  }

  return {
    file: filePath,
    components
  };
}

const options = parseCliArgs(process.argv.slice(2));
const files = await listTsxFiles();
const matches = files
  .map(scanFile)
  .filter((match): match is FileMatch => match !== null)
  .sort((left, right) => {
    const countDifference = right.components.length - left.components.length;
    return countDifference !== 0
      ? countDifference
      : left.file.localeCompare(right.file);
  });

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        scannedRoot: toPosix(srcRoot),
        minComponents: options.minComponents,
        fileCount: files.length,
        matches: matches.map((match) => ({
          file: formatRelative(match.file),
          componentCount: match.components.length,
          components: match.components
        }))
      },
      null,
      2
    )
  );
} else {
  console.log(
    `Scanned ${files.length} TSX files under ${formatRelative(srcRoot)}.`
  );
  console.log(
    `Files with at least ${options.minComponents} top-level React components: ${matches.length}`
  );
  console.log();

  if (matches.length === 0) {
    console.log('No matching TSX files found.');
  } else {
    for (const match of matches) {
      const componentList = match.components
        .map((component) => `${component.name}:${component.line}`)
        .join(', ');

      console.log(
        `- ${formatRelative(match.file)} (${match.components.length}): ${componentList}`
      );
    }
  }
}
