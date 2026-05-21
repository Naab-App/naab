import { pluralize } from '../summary';
import {
  finishChecker,
  loadChildJsonReport,
  parseCheckerArgv,
  printTruncatedList
} from './shared/child-json-report';

interface UnusedPermission {
  key: string;
  value: string;
  line: number;
}

interface PermissionsReport {
  permissionsFile?: string;
  permissionCount?: number;
  filesScanned?: number;
  usedCount?: number;
  unusedCount?: number;
  unused?: UnusedPermission[];
}

const MAX_ROWS = 25;
const { verbose, reportOnly } = parseCheckerArgv();
const { report } = await loadChildJsonReport<PermissionsReport>(
  'scripts/check/tools/find-unused-permissions.ts'
);

const unused = report.unused ?? [];
const permissionCount = report.permissionCount ?? 0;
const usedCount = report.usedCount ?? permissionCount - unused.length;
const unusedCount = report.unusedCount ?? unused.length;
const permissionsFile =
  report.permissionsFile ?? 'src/constants/core/permissions.ts';

console.log(`Scanned ${report.filesScanned ?? 0} files under src`);
console.log(
  `Permission constants: ${permissionCount} total, ${usedCount} used, ${unusedCount} unused`
);

if (unusedCount === 0) {
  console.log();
  console.log('No unused permission constants found.');
  finishChecker({
    reportOnly,
    hasIssues: false,
    reportOnlyLabel: 'unused permission constants'
  });
}

printTruncatedList({
  title: 'Unused permission constants',
  items: unused,
  total: unusedCount,
  verbose,
  maxRows: MAX_ROWS,
  formatItem: (item) =>
    `${item.key} (${item.value}) at ${permissionsFile}:${item.line}`,
  verboseHint:
    'Run "bun run scripts/check/tools/unused-permissions.ts --verbose" for the full list.'
});

finishChecker({
  reportOnly,
  hasIssues: true,
  reportOnlyLabel: 'unused permission constants'
});
