import { pluralize } from '../summary';
import {
  finishChecker,
  loadChildJsonReport,
  parseCheckerArgv,
  printTruncatedList
} from './shared/child-json-report';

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
const { verbose, reportOnly } = parseCheckerArgv();
const { report } = await loadChildJsonReport<RoutesReport>(
  'scripts/check/tools/find-unused-routes.ts'
);

const unused = report.unused ?? [];
const totalFiles = report.totalFiles ?? 0;
const referencedCount = report.referencedCount ?? totalFiles - unused.length;
const unusedCount = report.unusedCount ?? unused.length;

console.log(`Route tree: ${report.routeTreeFile ?? 'src/routeTree.gen.ts'}`);
console.log(
  `Scanned ${totalFiles} route files under src/routes (${referencedCount} referenced, ${unusedCount} unused)`
);

if (unusedCount === 0) {
  console.log();
  console.log('No unused route files found.');
  finishChecker({ reportOnly, hasIssues: false, reportOnlyLabel: 'unused route files' });
}

printTruncatedList({
  title: 'Unused route files',
  items: unused,
  total: unusedCount,
  verbose,
  maxRows: MAX_ROWS,
  formatItem: (item) =>
    `${item.file}${item.routeId ? ` [${item.routeId}]` : ''}`,
  verboseHint:
    'Run "bun run scripts/check/tools/unused-routes.ts --verbose" for the full list.'
});

finishChecker({
  reportOnly,
  hasIssues: true,
  reportOnlyLabel: 'unused route files'
});
