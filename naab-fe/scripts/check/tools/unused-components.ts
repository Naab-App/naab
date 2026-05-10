import { groupCounts, pluralize, sortCountEntries } from '../summary';

interface UnusedComponent {
  file: string;
  kind: string;
  deadIncoming: string[];
  nearestLiveAncestors: string[];
}

interface ComponentReport {
  entrypoints?: string[];
  unused?: UnusedComponent[];
}

const MAX_REFERENCE_ROWS = 10;
const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-unused-components.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0) {
  console.error(
    `find-unused-components.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );
  if (stdout.trim()) {
    console.error(stdout);
  }
  process.exit(proc.exitCode ?? 1);
}

let report: ComponentReport;
try {
  report = JSON.parse(stdout) as ComponentReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-unused-components.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const unused = report.unused ?? [];
const entrypoints = report.entrypoints ?? [];
const byKind = groupCounts(unused.map((item) => item.kind));
const withDeadRefs = unused
  .filter((item) => item.deadIncoming.length > 0)
  .sort(
    (left, right) =>
      right.deadIncoming.length - left.deadIncoming.length ||
      left.file.localeCompare(right.file)
  );

console.log(`Entrypoints: ${entrypoints.join(', ') || '(none)'}`);
console.log(
  `Unreachable component files: ${unused.length} across ${byKind.size} ${pluralize(byKind.size, 'kind')}`
);

if (unused.length === 0) {
  console.log();
  console.log('No unreachable component files found.');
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

if (verbose) {
  console.log();
  console.log('Unreachable component files under src/components:');
  for (const item of unused) {
    const deadRefs =
      item.deadIncoming.length > 0
        ? ` (${item.deadIncoming.length} dead ${pluralize(item.deadIncoming.length, 'ref')})`
        : '';
    console.log(`- ${item.file} [${item.kind}]${deadRefs}`);
  }
} else {
  console.log();
  console.log(
    'Run "bun run scripts/check/tools/unused-components.ts --verbose" for the full file list.'
  );
}

if (reportOnly) {
  console.log();
  console.log(
    'Report-only mode: unreachable components do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
