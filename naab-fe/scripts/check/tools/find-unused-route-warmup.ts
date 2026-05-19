import { existsSync, readFileSync } from 'node:fs';
import { join, normalize, relative, resolve } from 'node:path';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const routeTreeFile = join(srcRoot, 'routeTree.gen.ts');

const ROUTE_CODE_WARMUP_FILE = join(
  srcRoot,
  'utils/core/loaders/route-code-warmup.ts'
);
const PRELOAD_GLOB = 'src/hooks/**/*-preload.ts';

export type RouteWarmupReferenceKind = 'preload-target' | 'skip-key';

export interface RouteWarmupReference {
  kind: RouteWarmupReferenceKind;
  reference: string;
  source: string;
  line: number;
}

export interface RouteWarmupIssue extends RouteWarmupReference {
  reason: string;
}

export interface RouteWarmupReport {
  repoRoot: string;
  validFullPathCount: number;
  validRouteIdCount: number;
  referenceCount: number;
  issueCount: number;
  references: RouteWarmupReference[];
  issues: RouteWarmupIssue[];
}

interface CliOptions {
  json: boolean;
}

interface ParsedRouteTree {
  fullPaths: Set<string>;
  routeIds: Set<string>;
}

function parseCliArgs(argv: string[]): CliOptions {
  return {
    json: argv.includes('--json')
  };
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function readText(filePath: string): string {
  return readFileSync(filePath, 'utf8');
}

function findLineNumber(source: string, index: number): number {
  return source.slice(0, index).split('\n').length;
}

function parseUnionLiterals(block: string): string[] {
  const values: string[] = [];

  for (const match of block.matchAll(/\|\s*'([^']+)'/g)) {
    values.push(match[1]);
  }

  return values;
}

function parseRouteTree(source: string): ParsedRouteTree {
  const fullPaths = new Set<string>();
  const routeIds = new Set<string>();

  const fullPathsBlock = source.match(
    /fullPaths:\s*\n([\s\S]*?)\n\s*fileRoutesByTo:/
  );
  if (fullPathsBlock) {
    for (const value of parseUnionLiterals(fullPathsBlock[1])) {
      fullPaths.add(value);
    }
  }

  const routeIdBlock = source.match(/\bid:\s*\n([\s\S]*?)\n\s*fileRoutesById:/);
  if (routeIdBlock) {
    for (const value of parseUnionLiterals(routeIdBlock[1])) {
      routeIds.add(value);
    }
  }

  for (const match of source.matchAll(/fullPath:\s*'([^']+)'/g)) {
    fullPaths.add(match[1]);
  }

  for (const match of source.matchAll(
    /^\s+id:\s*'([^']+)'/gm
  )) {
    routeIds.add(match[1]);
  }

  return { fullPaths, routeIds };
}

function loadValidRoutes(): ParsedRouteTree {
  if (!existsSync(routeTreeFile)) {
    throw new Error(
      `Missing route tree at ${formatRelative(routeTreeFile)}. Run the router code generator first.`
    );
  }

  return parseRouteTree(readText(routeTreeFile));
}

function extractSkipKeys(source: string, filePath: string): RouteWarmupReference[] {
  const setMatch = source.match(
    /const ROUTE_WARMUP_SKIP_KEYS\s*=\s*new Set\(\[([\s\S]*?)\]\)/
  );
  if (!setMatch) {
    return [];
  }

  const references: RouteWarmupReference[] = [];
  const arrayContent = setMatch[1];
  const arrayOffset =
    (setMatch.index ?? 0) + setMatch[0].indexOf('[') + 1;

  for (const match of arrayContent.matchAll(/['"]([^'"]+)['"]/g)) {
    const index = arrayOffset + (match.index ?? 0);
    references.push({
      kind: 'skip-key',
      reference: match[1],
      source: formatRelative(filePath),
      line: findLineNumber(source, index)
    });
  }

  return references;
}

function extractPreloadTargets(
  source: string,
  filePath: string
): RouteWarmupReference[] {
  const references: RouteWarmupReference[] = [];

  for (const match of source.matchAll(
    /preloadRoute\(\{[\s\S]*?\bto:\s*['"]([^'"]+)['"]/g
  )) {
    const index = match.index ?? 0;
    references.push({
      kind: 'preload-target',
      reference: match[1],
      source: formatRelative(filePath),
      line: findLineNumber(source, index)
    });
  }

  return references;
}

async function listPreloadFiles(): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob(PRELOAD_GLOB);

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    files.push(normalize(join(repoRoot, file)));
  }

  return files.sort();
}

function collectWarmupReferences(): RouteWarmupReference[] {
  const references: RouteWarmupReference[] = [];

  if (existsSync(ROUTE_CODE_WARMUP_FILE)) {
    const source = readText(ROUTE_CODE_WARMUP_FILE);
    references.push(...extractSkipKeys(source, ROUTE_CODE_WARMUP_FILE));
  }

  return references;
}

async function collectPreloadReferences(): Promise<RouteWarmupReference[]> {
  const references: RouteWarmupReference[] = [];
  const preloadFiles = await listPreloadFiles();

  for (const filePath of preloadFiles) {
    const source = readText(filePath);
    references.push(...extractPreloadTargets(source, filePath));
  }

  return references;
}

function isValidPreloadTarget(path: string, fullPaths: Set<string>): boolean {
  return fullPaths.has(path);
}

function isValidSkipKey(
  key: string,
  fullPaths: Set<string>,
  routeIds: Set<string>
): boolean {
  return routeIds.has(key) || fullPaths.has(key);
}

export function analyzeRouteWarmupReferences(
  references: RouteWarmupReference[],
  routes: ParsedRouteTree
): RouteWarmupIssue[] {
  const issues: RouteWarmupIssue[] = [];

  for (const reference of references) {
    if (reference.kind === 'preload-target') {
      if (!isValidPreloadTarget(reference.reference, routes.fullPaths)) {
        issues.push({
          ...reference,
          reason: 'preloadRoute target is not a registered route path'
        });
      }
      continue;
    }

    if (!isValidSkipKey(reference.reference, routes.fullPaths, routes.routeIds)) {
      issues.push({
        ...reference,
        reason: 'Skip key does not match any route id or fullPath'
      });
    }
  }

  return issues.sort((left, right) => {
    const sourceCompare = left.source.localeCompare(right.source);
    if (sourceCompare !== 0) {
      return sourceCompare;
    }

    return left.line - right.line || left.reference.localeCompare(right.reference);
  });
}

export async function buildRouteWarmupReport(): Promise<RouteWarmupReport> {
  const routes = loadValidRoutes();
  const references = [
    ...collectWarmupReferences(),
    ...(await collectPreloadReferences())
  ];
  const issues = analyzeRouteWarmupReferences(references, routes);

  return {
    repoRoot: toPosix(repoRoot),
    validFullPathCount: routes.fullPaths.size,
    validRouteIdCount: routes.routeIds.size,
    referenceCount: references.length,
    issueCount: issues.length,
    references,
    issues
  };
}

function kindLabel(kind: RouteWarmupReferenceKind): string {
  switch (kind) {
    case 'preload-target':
      return 'preload target';
    case 'skip-key':
      return 'skip key';
  }
}

function printTextReport(report: RouteWarmupReport): void {
  console.log(
    `Validated ${report.referenceCount} warmup references against ${report.validFullPathCount} route paths and ${report.validRouteIdCount} route ids.`
  );
  console.log(`Stale warmup references: ${report.issueCount}`);

  if (report.issueCount === 0) {
    console.log();
    console.log('No stale route warmup references found.');
    return;
  }

  const byKind = new Map<RouteWarmupReferenceKind, RouteWarmupIssue[]>();
  for (const issue of report.issues) {
    const list = byKind.get(issue.kind) ?? [];
    list.push(issue);
    byKind.set(issue.kind, list);
  }

  for (const kind of ['preload-target', 'skip-key'] as const) {
    const list = byKind.get(kind) ?? [];
    if (list.length === 0) {
      continue;
    }

    console.log();
    console.log(`Stale ${kindLabel(kind)} (${list.length}):`);
    for (const issue of list) {
      console.log(
        `- ${issue.reference} (${issue.source}:${issue.line}) — ${issue.reason}`
      );
    }
  }
}

const options = parseCliArgs(process.argv.slice(2));
const report = await buildRouteWarmupReport();

if (options.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  printTextReport(report);
}

process.exit(report.issueCount > 0 ? 1 : 0);
