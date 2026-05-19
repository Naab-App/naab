import { pluralize } from '../summary';

interface UnusedRoute {
  file: string;
  routeId?: string;
}

interface RoutesReport {
  routeTreeFile?: string;
  totalFiles?: number;
  referencedCount?: number;
  unusedCount?: number;
  unused?: UnusedRoute[];
}

const MAX_ROWS = 25;
const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-unused-routes.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

let report: RoutesReport;
try {
  report = JSON.parse(stdout) as RoutesReport;
} catch (error) {
  if (proc.exitCode !== 0) {
    console.error(
      `find-unused-routes.ts exited with code ${proc.exitCode ?? 'unknown'}`
    );
  }
  console.error('Failed to parse JSON output from find-unused-routes.ts');
  console.error(error);
  console.error(stdout);
  process.exit(proc.exitCode ?? 1);
}

if (proc.exitCode !== 0 && proc.exitCode !== 1) {
  process.exit(proc.exitCode ?? 1);
}

const unused = report.unused ?? [];
const totalFiles = report.totalFiles ?? 0;
const referencedCount = report.referencedCount ?? totalFiles - unused.length;
const unusedCount = report.unusedCount ?? unused.length;
const routeTreeFile = report.routeTreeFile ?? 'src/routeTree.gen.ts';

console.log(`Route tree: ${routeTreeFile}`);
console.log(
  `Scanned ${totalFiles} route files under src/routes (${referencedCount} referenced, ${unusedCount} unused)`
);

if (unusedCount === 0) {
  console.log();
  console.log('No unused route files found.');
  process.exit(0);
}

const visible = verbose ? unused : unused.slice(0, MAX_ROWS);

console.log();
console.log(
  verbose
    ? 'Unused route files:'
    : `Unused route files (${visible.length} of ${unusedCount}):`
);
for (const item of visible) {
  const routeIdSuffix = item.routeId ? ` [${item.routeId}]` : '';
  console.log(`- ${item.file}${routeIdSuffix}`);
}

if (!verbose && unusedCount > MAX_ROWS) {
  console.log(
    `... ${unusedCount - MAX_ROWS} more ${pluralize(unusedCount - MAX_ROWS, 'file')}`
  );
  console.log(
    'Run "bun run scripts/check/tools/unused-routes.ts --verbose" for the full list.'
  );
}

if (reportOnly) {
  console.log();
  console.log(
    'Report-only mode: unused route files do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
