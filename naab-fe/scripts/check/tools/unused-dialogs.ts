import { groupCounts, pluralize, sortCountEntries } from '../summary';

interface UnusedDialog {
  file: string;
  kind: string;
  deadIncoming: string[];
  nearestLiveAncestors: string[];
}

interface DialogReport {
  totalFiles?: number;
  totalDialogs?: number;
  usageRootCount?: number;
  usageRoots?: string[];
  dialogStoreRoots?: string[];
  unresolvedDynamicImporters?: string[];
  unused?: UnusedDialog[];
}

const MAX_REFERENCE_ROWS = 10;
const MAX_UNUSED_ROWS = 20;
const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-unused-dialogs.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0) {
  console.error(
    `find-unused-dialogs.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );
  if (stdout.trim()) {
    console.error(stdout);
  }
  process.exit(proc.exitCode ?? 1);
}

let report: DialogReport;
try {
  report = JSON.parse(stdout) as DialogReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-unused-dialogs.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const unused = report.unused ?? [];
const usageRootCount = report.usageRootCount ?? report.usageRoots?.length ?? 0;
const totalFiles = report.totalFiles ?? 0;
const totalDialogs = report.totalDialogs ?? 0;
const dialogStoreRoots = report.dialogStoreRoots ?? [];
const unresolvedDynamicImporters = report.unresolvedDynamicImporters ?? [];
const byKind = groupCounts(unused.map((item) => item.kind));
const withDeadRefs = unused
  .filter((item) => item.deadIncoming.length > 0)
  .sort(
    (left, right) =>
      right.deadIncoming.length - left.deadIncoming.length ||
      left.file.localeCompare(right.file)
  );

console.log(
  `Scanned ${totalFiles} source files | ${totalDialogs} dialog component files`
);
console.log(
  `Usage roots: ${usageRootCount} files outside dialogts (+ ${dialogStoreRoots.length} under src/stores/dialogs)`
);
console.log(
  `Unused dialog files: ${unused.length} across ${byKind.size} ${pluralize(byKind.size, 'kind')}`
);

if (unused.length === 0) {
  console.log();
  console.log('No unused dialog files found.');
  process.exit(0);
}

console.log();
console.log('By kind:');
for (const [kind, count] of sortCountEntries(byKind.entries())) {
  console.log(`- ${kind}: ${count}`);
}

if (withDeadRefs.length > 0) {
  console.log();
  console.log('Most referenced dead files:');
  for (const item of withDeadRefs.slice(0, MAX_REFERENCE_ROWS)) {
    console.log(`- ${item.file}: ${item.deadIncoming.length} dead refs`);
  }
}

const visibleUnused = verbose ? unused : unused.slice(0, MAX_UNUSED_ROWS);

console.log();
console.log(
  verbose
    ? 'Unused dialog files under src/components/dialogts:'
    : `Unused dialog files (${visibleUnused.length} of ${unused.length}):`
);
for (const item of visibleUnused) {
  const deadRefs =
    item.deadIncoming.length > 0
      ? ` (${item.deadIncoming.length} dead ${pluralize(item.deadIncoming.length, 'ref')})`
      : '';
  console.log(`- ${item.file} [${item.kind}]${deadRefs}`);
}

if (!verbose && unused.length > MAX_UNUSED_ROWS) {
  console.log(
    `... ${unused.length - MAX_UNUSED_ROWS} more ${pluralize(
      unused.length - MAX_UNUSED_ROWS,
      'file'
    )}`
  );
  console.log(
    'Run "bun run scripts/check/tools/unused-dialogs.ts --verbose" for the full file list.'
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
    'Report-only mode: unused dialogs do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
