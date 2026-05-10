import { readFileSync, readdirSync } from 'node:fs';
import {
  basename,
  extname,
  join,
  normalize,
  relative,
  resolve
} from 'node:path';
import { COLORS } from '../constants';

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'] as const;
const SRC_ROOT = resolve('src');
const MAX_ROWS_PER_RULE = 20;
const reportOnly = process.argv.includes('--report-only');

interface Threshold {
  name: string;
  pattern: RegExp;
  maxLines: number;
  maxComplexity: number;
}

interface FileMetrics {
  file: string;
  lines: number;
  complexity: number;
  threshold: Threshold;
}

interface Violation {
  rule: string;
  file: string;
  message: string;
}

const thresholds: Threshold[] = [
  {
    name: 'routes',
    pattern: /^src\/routes\//,
    maxLines: 90,
    maxComplexity: 15
  },
  {
    name: 'ui-components',
    pattern: /^src\/components\/ui\//,
    maxLines: 450,
    maxComplexity: 65
  },
  {
    name: 'app-components',
    pattern: /^src\/components\//,
    maxLines: 550,
    maxComplexity: 75
  },
  {
    name: 'hooks',
    pattern: /^src\/hooks\//,
    maxLines: 650,
    maxComplexity: 90
  },
  {
    name: 'convex-data',
    pattern: /^src\/lib\/convex\/data\//,
    maxLines: 450,
    maxComplexity: 70
  },
  {
    name: 'lib',
    pattern: /^src\/lib\//,
    maxLines: 550,
    maxComplexity: 80
  },
  {
    name: 'utils',
    pattern: /^src\/utils\//,
    maxLines: 650,
    maxComplexity: 90
  },
  {
    name: 'default',
    pattern: /^src\//,
    maxLines: 600,
    maxComplexity: 85
  }
];

const violations: Violation[] = [];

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

function getThreshold(filePath: string): Threshold {
  const relativePath = formatRelative(filePath);

  return (
    thresholds.find((threshold) => threshold.pattern.test(relativePath)) ??
    thresholds[thresholds.length - 1]
  );
}

function countComplexity(content: string): number {
  const stripped = stripCommentsAndStrings(content);
  const patterns = [
    /\bif\b/g,
    /\bfor\b/g,
    /\bwhile\b/g,
    /\bdo\b/g,
    /\bswitch\b/g,
    /\bcase\b/g,
    /\bcatch\b/g,
    /(?<!\?)\?(?![.?:?])/g,
    /&&/g,
    /\|\|/g
  ];

  return patterns.reduce((score, pattern) => {
    const matches = stripped.match(pattern);

    return score + (matches?.length ?? 0);
  }, 0);
}

function stripCommentsAndStrings(content: string): string {
  return content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/`(?:\\[\s\S]|[^`\\])*`/g, '``')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, '""');
}

function getMetrics(filePath: string): FileMetrics {
  const content = readFileSync(filePath, 'utf8');

  return {
    file: filePath,
    lines: content.split(/\r?\n/).length,
    complexity: countComplexity(content),
    threshold: getThreshold(filePath)
  };
}

function report(rule: string, file: string, message: string) {
  violations.push({ rule, file, message });
}

function checkMetrics(metrics: FileMetrics[]) {
  for (const metric of metrics) {
    if (metric.lines > metric.threshold.maxLines) {
      report(
        'max-file-lines',
        metric.file,
        `${metric.lines} lines exceeds ${metric.threshold.name} limit of ${metric.threshold.maxLines}.`
      );
    }

    if (metric.complexity > metric.threshold.maxComplexity) {
      report(
        'max-file-complexity',
        metric.file,
        `Complexity score ${metric.complexity} exceeds ${metric.threshold.name} limit of ${metric.threshold.maxComplexity}.`
      );
    }
  }
}

console.warn(
  `\n${COLORS.bold}Running file size and complexity checks...${COLORS.reset}\n`
);

const start = performance.now();
const files = walkSourceFiles(SRC_ROOT);
const metrics = files.map(getMetrics);

checkMetrics(metrics);

const duration = Math.round(performance.now() - start);

if (violations.length === 0) {
  console.warn(
    `  ${COLORS.green}OK${COLORS.reset} ${files.length} files are within size and complexity limits ${COLORS.dim}${duration}ms${COLORS.reset}`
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
  const sortedViolations = [...ruleViolations].sort((left, right) =>
    left.file.localeCompare(right.file)
  );

  console.warn(
    `  ${COLORS.red}ERR${COLORS.reset} ${COLORS.cyan}${rule}${COLORS.reset} ${COLORS.dim}(${ruleViolations.length} errors)${COLORS.reset}`
  );

  for (const violation of sortedViolations.slice(0, MAX_ROWS_PER_RULE)) {
    console.warn(
      `    ${COLORS.red}${formatRelative(violation.file)}${COLORS.reset}: ${violation.message}`
    );
  }

  if (ruleViolations.length > MAX_ROWS_PER_RULE) {
    console.warn(
      `    ${COLORS.dim}... and ${ruleViolations.length - MAX_ROWS_PER_RULE} more${COLORS.reset}`
    );
  }
}

console.warn(
  `\n  ${COLORS.red}${violations.length} file size/complexity errors${COLORS.reset} ${COLORS.dim}${duration}ms${COLORS.reset}`
);

if (reportOnly) {
  console.warn();
  console.warn(
    'Report-only mode: file size and complexity violations do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
