import {
  formatDeadRefSuffix,
  runDeadFileUnusedReport
} from './shared/dead-file-report';

await runDeadFileUnusedReport({
  findScript: 'scripts/check/tools/find-unused-pages.ts',
  reportOnlyLabel: 'unused pages',
  noIssuesMessage: 'No unused page files found.',
  summarize: (report) => {
    const unused = report.unused ?? [];
    const usageRootCount = report.usageRootCount ?? report.usageRoots?.length ?? 0;
    const totalPageFiles = report.totalPageFiles ?? unused.length;
    console.log(
      `Scanned ${report.totalFiles ?? 0} source files | ${totalPageFiles} page files`
    );
    console.log(`Usage roots: ${usageRootCount} route files + main.tsx`);
    console.log(`Unused page files: ${unused.length}`);
  },
  formatUnusedItem: (item) => `${item.file}${formatDeadRefSuffix(item.deadIncoming)}`,
  unusedListTitle: 'Unused page files under src/pages',
  verboseHint:
    'Run "bun run scripts/check/tools/unused-pages.ts --verbose" for the full file list.'
});
