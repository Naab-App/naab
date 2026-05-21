import { groupCounts, pluralize, sortCountEntries } from '../summary';
import {
  finishChecker,
  loadChildJsonReport,
  parseCheckerArgv,
  printTruncatedList
} from './shared/child-json-report';
import { formatDeadRefSuffix } from './shared/dead-file-report';

interface UnusedComponent {
  file: string;
  kind: string;
  deadIncoming: string[];
}

interface ComponentReport {
  totalFiles?: number;
  totalComponents?: number;
  usageRootCount?: number;
  unresolvedDynamicImporters?: string[];
  unused?: UnusedComponent[];
}

const MAX_REFERENCE_ROWS = 10;
const MAX_UNUSED_ROWS = 20;
const { verbose, reportOnly } = parseCheckerArgv();
const { report } = await loadChildJsonReport<ComponentReport>(
  'scripts/check/tools/find-unused-components.ts',
  { allowExitCode1: false }
);

const unused = report.unused ?? [];
const byKind = groupCounts(unused.map((item) => item.kind));
const withDeadRefs = unused
  .filter((item) => item.deadIncoming.length > 0)
  .sort(
    (left, right) =>
      right.deadIncoming.length - left.deadIncoming.length ||
      left.file.localeCompare(right.file)
  );

console.log(
  `Scanned ${report.totalFiles ?? 0} source files | ${report.totalComponents ?? 0} component files`
);
console.log(`Usage roots: ${report.usageRootCount ?? 0} non-component source files`);
console.log(
  `Unused component files: ${unused.length} across ${byKind.size} ${pluralize(byKind.size, 'kind')}`
);

if (unused.length === 0) {
  console.log();
  console.log('No unused component files found.');
  finishChecker({ reportOnly, hasIssues: false, reportOnlyLabel: 'unused components' });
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

printTruncatedList({
  title: 'Unused component files under src/components',
  items: unused,
  total: unused.length,
  verbose,
  maxRows: MAX_UNUSED_ROWS,
  formatItem: (item) =>
    `${item.file} [${item.kind}]${formatDeadRefSuffix(item.deadIncoming)}`,
  verboseHint:
    'Run "bun run scripts/check/tools/unused-components.ts --verbose" for the full file list.'
});

const unresolved = report.unresolvedDynamicImporters ?? [];
if (unresolved.length > 0) {
  console.log();
  console.log(`Non-literal dynamic import sites observed: ${unresolved.length}`);
  if (verbose) {
    for (const importer of unresolved) {
      console.log(`- ${importer}`);
    }
  }
}

finishChecker({ reportOnly, hasIssues: true, reportOnlyLabel: 'unused components' });
