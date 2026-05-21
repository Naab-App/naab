import { groupCounts, pluralize, sortCountEntries } from '../summary';
import {
  finishChecker,
  loadChildJsonReport,
  parseCheckerArgv,
  printTruncatedList
} from './shared/child-json-report';
import { formatDeadRefSuffix } from './shared/dead-file-report';

interface UnusedDialog {
  file: string;
  kind: string;
  deadIncoming: string[];
}

interface DialogReport {
  totalFiles?: number;
  totalDialogs?: number;
  usageRootCount?: number;
  dialogStoreRoots?: string[];
  unresolvedDynamicImporters?: string[];
  unused?: UnusedDialog[];
}

const MAX_REFERENCE_ROWS = 10;
const MAX_UNUSED_ROWS = 20;
const { verbose, reportOnly } = parseCheckerArgv();
const { report } = await loadChildJsonReport<DialogReport>(
  'scripts/check/tools/find-unused-dialogs.ts',
  { allowExitCode1: false }
);

const unused = report.unused ?? [];
const dialogStoreRoots = report.dialogStoreRoots ?? [];
const byKind = groupCounts(unused.map((item) => item.kind));
const withDeadRefs = unused
  .filter((item) => item.deadIncoming.length > 0)
  .sort(
    (left, right) =>
      right.deadIncoming.length - left.deadIncoming.length ||
      left.file.localeCompare(right.file)
  );

console.log(
  `Scanned ${report.totalFiles ?? 0} source files | ${report.totalDialogs ?? 0} dialog component files`
);
console.log(
  `Usage roots: ${report.usageRootCount ?? 0} files outside dialogts (+ ${dialogStoreRoots.length} under src/stores/dialogs)`
);
console.log(
  `Unused dialog files: ${unused.length} across ${byKind.size} ${pluralize(byKind.size, 'kind')}`
);

if (unused.length === 0) {
  console.log();
  console.log('No unused dialog files found.');
  finishChecker({ reportOnly, hasIssues: false, reportOnlyLabel: 'unused dialogs' });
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
  title: 'Unused dialog files under src/components/dialogts',
  items: unused,
  total: unused.length,
  verbose,
  maxRows: MAX_UNUSED_ROWS,
  formatItem: (item) =>
    `${item.file} [${item.kind}]${formatDeadRefSuffix(item.deadIncoming)}`,
  verboseHint:
    'Run "bun run scripts/check/tools/unused-dialogs.ts --verbose" for the full file list.'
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

finishChecker({ reportOnly, hasIssues: true, reportOnlyLabel: 'unused dialogs' });
