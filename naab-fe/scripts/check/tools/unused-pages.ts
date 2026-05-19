import { pluralize } from '../summary';

interface UnusedPage {
  file: string;
  deadIncoming: string[];
  nearestLiveAncestors: string[];
}

interface PageReport {
  totalFiles?: number;
  totalPageFiles?: number;
  usageRootCount?: number;
  usageRoots?: string[];
  unresolvedDynamicImporters?: string[];
  unused?: UnusedPage[];
}

const MAX_REFERENCE_ROWS = 10;
const MAX_UNUSED_ROWS = 20;
const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-unused-pages.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0) {
  console.error(
    `find-unused-pages.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );
  if (stdout.trim()) {
    console.error(stdout);
  }
  process.exit(proc.exitCode ?? 1);
}

let report: PageReport;
try {
  report = JSON.parse(stdout) as PageReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-unused-pages.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const unused = report.unused ?? [];
const usageRootCount = report.usageRootCount ?? report.usageRoots?.length ?? 0;
const totalFiles = report.totalFiles ?? 0;
const totalPageFiles = report.totalPageFiles ?? 0;
const unresolvedDynamicImporters = report.unresolvedDynamicImporters ?? [];
const withDeadRefs = unused
  .filter((item) => item.deadIncoming.length > 0)
  .sort(
    (left, right) =>
      right.deadIncoming.length - left.deadIncoming.length ||
      left.file.localeCompare(right.file)
  );

console.log(`Scanned ${totalFiles} source files | ${totalPageFiles} page files`);
console.log(`Usage roots: ${usageRootCount} route files + main.tsx`);
console.log(`Unused page files: ${unused.length}`);

if (unused.length === 0) {
  console.log();
  console.log('No unused page files found.');
  process.exit(0);
}

if (withDeadRefs.length > 0) {
  console.log();
  console.log('Most referenced dead page files:');
  for (const item of withDeadRefs.slice(0, MAX_REFERENCE_ROWS)) {
    console.log(`- ${item.file}: ${item.deadIncoming.length} dead refs`);
  }
}

const visibleUnused = verbose ? unused : unused.slice(0, MAX_UNUSED_ROWS);

console.log();
console.log(
  verbose
    ? 'Unused page files under src/pages:'
    : `Unused page files (${visibleUnused.length} of ${unused.length}):`
);
for (const item of visibleUnused) {
  const deadRefs =
    item.deadIncoming.length > 0
      ? ` (${item.deadIncoming.length} dead ${pluralize(item.deadIncoming.length, 'ref')})`
      : '';
  console.log(`- ${item.file}${deadRefs}`);
}

if (!verbose && unused.length > MAX_UNUSED_ROWS) {
  console.log(
    `... ${unused.length - MAX_UNUSED_ROWS} more ${pluralize(
      unused.length - MAX_UNUSED_ROWS,
      'file'
    )}`
  );
  console.log(
    'Run "bun run scripts/check/tools/unused-pages.ts --verbose" for the full file list.'
  );
}

if (unresolvedDynamicImporters.length > 0) {
  console.log();
  console.log(
    `Non-literal dynamic import sites observed: ${unresolvedDynamicImporters.length}`
  );
  if (verbose) {
    for (const importer of unresolvedDynamicImporters) {
      console.log(`- ${importer}`);
    }
  }
}

if (reportOnly) {
  console.log();
  console.log(
    'Report-only mode: unused pages do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
