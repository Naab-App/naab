import { readdirSync, readFileSync } from 'node:fs';
import {
  basename,
  dirname,
  extname,
  isAbsolute,
  join,
  normalize,
  relative,
  resolve
} from 'node:path';
import { COLORS } from '../constants';

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'] as const;
const INDEX_FILE = 'index.ts';
const SRC_ROOT = resolve('src');
const MAX_ROWS_PER_RULE = 20;
const reportOnly = process.argv.includes('--report-only');

interface BarrelInfo {
  dir: string;
  indexFile: string;
}

interface ImportReference {
  specifier: string;
  line: number;
  targetFile: string | null;
}

interface Violation {
  rule: string;
  path: string;
  line?: number;
  message: string;
}

const violations: Violation[] = [];

function report(rule: string, path: string, message: string, line?: number) {
  violations.push({ rule, path, message, line });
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
  const normalized = `/${toPosix(relative('.', filePath))}/`;

  return [
    '/node_modules/',
    '/dist/',
    '/.git/',
    '/routeTree.gen.',
    '/@types/generated/'
  ].some((segment) => normalized.includes(segment));
}

function walkSourceFiles(rootDir: string): string[] {
  const files: string[] = [];

  function walk(dirPath: string) {
    for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
      const entryPath = normalize(join(dirPath, entry.name));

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

function isDescendantOrSelf(filePath: string, dirPath: string): boolean {
  const relativePath = relative(dirPath, filePath);

  return (
    relativePath === '' ||
    (!!relativePath &&
      !relativePath.startsWith('..') &&
      !isAbsolute(relativePath))
  );
}

function resolveSourceTarget(basePath: string, sourceFileSet: Set<string>) {
  const candidates = [
    basePath,
    ...SOURCE_EXTENSIONS.map((extension) => `${basePath}${extension}`),
    ...SOURCE_EXTENSIONS.map((extension) => join(basePath, `index${extension}`))
  ].map((candidate) => resolve(normalize(candidate)));

  for (const candidate of candidates) {
    if (sourceFileSet.has(candidate)) {
      return candidate;
    }
  }

  return null;
}

function resolveSpecifier(
  specifier: string,
  importer: string,
  sourceFileSet: Set<string>
): string | null {
  if (specifier.startsWith('@/')) {
    return resolveSourceTarget(
      join(SRC_ROOT, specifier.slice(2)),
      sourceFileSet
    );
  }

  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    return resolveSourceTarget(
      resolve(dirname(importer), specifier),
      sourceFileSet
    );
  }

  return null;
}

function getImportReferences(
  filePath: string,
  sourceFileSet: Set<string>,
  options: { exportsOnly?: boolean } = {}
): ImportReference[] {
  const content = readFileSync(filePath, 'utf8');
  const references: ImportReference[] = [];
  const declarationPattern = options.exportsOnly
    ? /export\s+(?:type\s+)?(?:[^'"`;]+?\s+from\s+)['"]([^'"]+)['"]/g
    : /(?:import|export)\s+(?:type\s+)?(?:[^'"`;]+?\s+from\s+)?['"]([^'"]+)['"]/g;
  const lineStarts = getLineStarts(content);

  declarationPattern.lastIndex = 0;

  let match: RegExpExecArray | null = null;
  while ((match = declarationPattern.exec(content)) !== null) {
    references.push({
      specifier: match[1],
      line: getLineNumber(lineStarts, match.index),
      targetFile: resolveSpecifier(match[1], filePath, sourceFileSet)
    });
  }

  return references;
}

function getLineStarts(content: string): number[] {
  const starts = [0];

  for (let index = 0; index < content.length; index++) {
    if (content[index] === '\n') {
      starts.push(index + 1);
    }
  }

  return starts;
}

function getLineNumber(lineStarts: number[], offset: number): number {
  let low = 0;
  let high = lineStarts.length - 1;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);

    if (lineStarts[middle] <= offset) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return high + 1;
}

function findBarrels(sourceFiles: string[]): BarrelInfo[] {
  return sourceFiles
    .filter((file) => basename(file) === INDEX_FILE)
    .map((indexFile) => ({ dir: dirname(indexFile), indexFile }))
    .sort((left, right) => right.dir.length - left.dir.length);
}

function getClosestBarrel(
  targetFile: string,
  barrels: BarrelInfo[]
): BarrelInfo | null {
  return (
    barrels.find(
      (barrel) =>
        targetFile === barrel.indexFile ||
        isDescendantOrSelf(targetFile, barrel.dir)
    ) ?? null
  );
}

function getBarrelSpecifier(barrel: BarrelInfo): string {
  return `@/${toPosix(relative(SRC_ROOT, barrel.dir))}`;
}

function isIndexPathSpecifier(specifier: string): boolean {
  return /(?:^|\/)index(?:\.[tj]sx?)?$/.test(specifier);
}

function checkStaleAndMissingExports(
  barrels: BarrelInfo[],
  sourceFileSet: Set<string>
) {
  for (const barrel of barrels) {
    const references = getImportReferences(barrel.indexFile, sourceFileSet, {
      exportsOnly: true
    });

    for (const reference of references) {
      const isLocalReference =
        reference.specifier.startsWith('@/') ||
        reference.specifier.startsWith('./') ||
        reference.specifier.startsWith('../');

      if (!isLocalReference) {
        continue;
      }

      if (!reference.targetFile) {
        report(
          'stale-barrel-export',
          barrel.indexFile,
          `Export target "${reference.specifier}" does not resolve to a source file.`,
          reference.line
        );
        continue;
      }
    }
  }
}

function checkPublicImports(
  sourceFiles: string[],
  barrels: BarrelInfo[],
  sourceFileSet: Set<string>
) {
  const exportedByBarrel = buildExportedByBarrel(barrels, sourceFileSet);
  const reportedMissingExports = new Set<string>();

  for (const file of sourceFiles) {
    if (basename(file) === INDEX_FILE) {
      continue;
    }

    const references = getImportReferences(file, sourceFileSet);

    for (const reference of references) {
      if (!reference.targetFile) {
        continue;
      }

      const barrel = getClosestBarrel(reference.targetFile, barrels);

      if (!barrel) {
        continue;
      }

      if (isDescendantOrSelf(file, barrel.dir)) {
        continue;
      }

      const shouldUseBarrel =
        reference.targetFile !== barrel.indexFile ||
        isIndexPathSpecifier(reference.specifier);

      if (!shouldUseBarrel) {
        continue;
      }

      const missingExportKey = `${barrel.indexFile}::${reference.targetFile}`;
      const shouldCheckExport = reference.targetFile !== barrel.indexFile;

      if (
        shouldCheckExport &&
        !exportedByBarrel.get(barrel.indexFile)?.has(reference.targetFile) &&
        !reportedMissingExports.has(missingExportKey)
      ) {
        reportedMissingExports.add(missingExportKey);
        report(
          'missing-barrel-export',
          barrel.indexFile,
          `Missing export for publicly imported module "${formatRelative(reference.targetFile)}".`
        );
      }

      report(
        'deep-barrel-import',
        file,
        `Import "${reference.specifier}" reaches into a barrel folder. Use "${getBarrelSpecifier(barrel)}" instead.`,
        reference.line
      );
    }
  }
}

function buildExportedByBarrel(
  barrels: BarrelInfo[],
  sourceFileSet: Set<string>
): Map<string, Set<string>> {
  const exportedByBarrel = new Map<string, Set<string>>();

  for (const barrel of barrels) {
    const references = getImportReferences(barrel.indexFile, sourceFileSet, {
      exportsOnly: true
    });
    const exportedFiles = new Set<string>();

    for (const reference of references) {
      if (reference.targetFile) {
        exportedFiles.add(reference.targetFile);
      }
    }

    exportedByBarrel.set(barrel.indexFile, exportedFiles);
  }

  return exportedByBarrel;
}

console.warn(
  `\n${COLORS.bold}Running barrel export checks...${COLORS.reset}\n`
);

const start = performance.now();
const sourceFiles = walkSourceFiles(SRC_ROOT);
const sourceFileSet = new Set(sourceFiles);
const barrels = findBarrels(sourceFiles);

checkStaleAndMissingExports(barrels, sourceFileSet);
checkPublicImports(sourceFiles, barrels, sourceFileSet);

const duration = Math.round(performance.now() - start);

if (violations.length === 0) {
  console.warn(
    `  ${COLORS.green}OK${COLORS.reset} ${barrels.length} barrels are consistent ${COLORS.dim}${duration}ms${COLORS.reset}`
  );
  process.exit(0);
}

const byRule = new Map<string, Violation[]>();

for (const violation of violations) {
  const list = byRule.get(violation.rule) ?? [];
  list.push(violation);
  byRule.set(violation.rule, list);
}

for (const [rule, ruleViolations] of byRule) {
  console.warn(
    `  ${COLORS.red}ERR${COLORS.reset} ${COLORS.cyan}${rule}${COLORS.reset} ${COLORS.dim}(${ruleViolations.length} errors)${COLORS.reset}`
  );

  for (const violation of ruleViolations.slice(0, MAX_ROWS_PER_RULE)) {
    const line = violation.line ? `:${violation.line}` : '';
    console.warn(
      `    ${COLORS.red}${formatRelative(violation.path)}${line}${COLORS.reset}: ${violation.message}`
    );
  }

  if (ruleViolations.length > MAX_ROWS_PER_RULE) {
    console.warn(
      `    ${COLORS.dim}... and ${ruleViolations.length - MAX_ROWS_PER_RULE} more${COLORS.reset}`
    );
  }
}

console.warn(
  `\n  ${COLORS.red}${violations.length} barrel export errors${COLORS.reset} ${COLORS.dim}${duration}ms${COLORS.reset}`
);

if (reportOnly) {
  console.warn();
  console.warn(
    'Report-only mode: barrel export violations do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
