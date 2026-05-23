import { groupCounts, pluralize, sortCountEntries } from '../summary';
import {
  formatDeadRefSuffix,
  runDeadFileUnusedReport
} from './shared/dead-file-report';

interface UnusedComponent {
  file: string;
  kind: string;
  deadIncoming: string[];
}

await runDeadFileUnusedReport({
  findScript: 'scripts/check/tools/find-unused-components.ts',
  reportOnlyLabel: 'unused components',
  noIssuesMessage: 'No unused component files found.',
  summarize: (report) => {
    const unused = report.unused ?? [];
    const byKind = groupCounts(unused.map((item) => item.kind));

    console.log(
      `Scanned ${report.totalFiles ?? 0} source files | ${report.totalComponents ?? 0} component files`
    );
    console.log(
      `Usage roots: ${report.usageRootCount ?? 0} non-component source files`
    );
    console.log(
      `Unused component files: ${unused.length} across ${byKind.size} ${pluralize(byKind.size, 'kind')}`
    );
  },
  printKindBreakdown: (items: UnusedComponent[]) => {
    const byKind = groupCounts(items.map((item) => item.kind));

    console.log();
    console.log('By kind:');
    for (const [kind, count] of sortCountEntries(byKind.entries())) {
      console.log(`- ${kind}: ${count}`);
    }
  },
  formatUnusedItem: (item) =>
    `${item.file} [${item.kind}]${formatDeadRefSuffix(item.deadIncoming)}`,
  unusedListTitle: 'Unused component files under src/components',
  verboseHint:
    'Run "bun run scripts/check/tools/unused-components.ts --verbose" for the full file list.'
});
