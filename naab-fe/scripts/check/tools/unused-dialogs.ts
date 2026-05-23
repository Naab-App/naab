import { groupCounts, pluralize, sortCountEntries } from '../summary';
import {
  formatDeadRefSuffix,
  runDeadFileUnusedReport
} from './shared/dead-file-report';

interface UnusedDialog {
  file: string;
  kind: string;
  deadIncoming: string[];
}

interface DialogReport {
  totalDialogs?: number;
  usageRootCount?: number;
  dialogStoreRoots?: string[];
}

await runDeadFileUnusedReport({
  findScript: 'scripts/check/tools/find-unused-dialogs.ts',
  reportOnlyLabel: 'unused dialogs',
  noIssuesMessage: 'No unused dialog files found.',
  summarize: (report) => {
    const unused = report.unused ?? [];
    const dialogReport = report as DialogReport;
    const byKind = groupCounts(unused.map((item) => item.kind));
    const dialogStoreRoots = dialogReport.dialogStoreRoots ?? [];

    console.log(
      `Scanned ${report.totalFiles ?? 0} source files | ${dialogReport.totalDialogs ?? 0} dialog component files`
    );
    console.log(
      `Usage roots: ${dialogReport.usageRootCount ?? 0} files outside src/components/dialogts (+ ${dialogStoreRoots.length} under src/stores/dialogs)`
    );
    console.log(
      `Unused dialog files: ${unused.length} across ${byKind.size} ${pluralize(byKind.size, 'kind')}`
    );
  },
  printKindBreakdown: (items: UnusedDialog[]) => {
    const byKind = groupCounts(items.map((item) => item.kind));

    console.log();
    console.log('By kind:');
    for (const [kind, count] of sortCountEntries(byKind.entries())) {
      console.log(`- ${kind}: ${count}`);
    }
  },
  formatUnusedItem: (item) =>
    `${item.file} [${item.kind}]${formatDeadRefSuffix(item.deadIncoming)}`,
  unusedListTitle: 'Unused dialog files under src/components/dialogts',
  verboseHint:
    'Run "bun run scripts/check/tools/unused-dialogs.ts --verbose" for the full file list.'
});
