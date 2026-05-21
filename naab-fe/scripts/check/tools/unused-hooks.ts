import { groupCounts, pluralize, sortCountEntries } from '../summary';
import {
  finishChecker,
  loadChildJsonReport,
  parseCheckerArgv,
  printSection
} from './shared/child-json-report';

interface HooksReport {
  hookFilesScanned?: number;
  unusedExportCount?: number;
  unusedLocalFunctionCount?: number;
  unusedReturnPropertyCount?: number;
  unusedExports?: { file: string; name: string; kind: string; line: number }[];
  unusedLocalFunctions?: { file: string; name: string; line: number }[];
  unusedReturnProperties?: {
    file: string;
    hookName: string;
    propertyName: string;
    line: number;
  }[];
}

const MAX_ROWS = 25;
const { verbose, reportOnly } = parseCheckerArgv();
const { report } = await loadChildJsonReport<HooksReport>(
  'scripts/check/tools/find-unused-hooks.ts'
);

const unusedExports = report.unusedExports ?? [];
const unusedLocalFunctions = report.unusedLocalFunctions ?? [];
const unusedReturnProperties = report.unusedReturnProperties ?? [];
const exportCount = report.unusedExportCount ?? unusedExports.length;
const localFunctionCount =
  report.unusedLocalFunctionCount ?? unusedLocalFunctions.length;
const returnPropertyCount =
  report.unusedReturnPropertyCount ?? unusedReturnProperties.length;
const totalIssues = exportCount + localFunctionCount + returnPropertyCount;

console.log(`Scanned ${report.hookFilesScanned ?? 0} hook files under src/hooks`);
console.log(
  `Unused hook symbols: ${totalIssues} (${exportCount} ${pluralize(exportCount, 'export')}, ${localFunctionCount} local ${pluralize(localFunctionCount, 'function')}, ${returnPropertyCount} return ${pluralize(returnPropertyCount, 'property', 'properties')})`
);

if (totalIssues === 0) {
  console.log();
  console.log('No unused hook symbols found.');
  finishChecker({ reportOnly, hasIssues: false, reportOnlyLabel: 'unused hook symbols' });
}

const exportKinds = groupCounts(unusedExports.map((item) => item.kind));
if (exportKinds.size > 0) {
  console.log();
  console.log('Unused exports by kind:');
  for (const [kind, count] of sortCountEntries(exportKinds.entries())) {
    console.log(`- ${kind}: ${count}`);
  }
}

const hint =
  'Run "bun run scripts/check/tools/unused-hooks.ts --verbose" for the full list.';

printSection({
  title: 'Unused exports in hook files',
  items: unusedExports,
  total: exportCount,
  verbose,
  maxRows: MAX_ROWS,
  formatItem: (item) => `${item.file}:${item.line} ${item.name} [${item.kind}]`,
  verboseHint: hint
});
printSection({
  title: 'Unused module-level functions in hook files',
  items: unusedLocalFunctions,
  total: localFunctionCount,
  verbose,
  maxRows: MAX_ROWS,
  formatItem: (item) => `${item.file}:${item.line} ${item.name}()`,
  verboseHint: hint
});
printSection({
  title: 'Unused return properties from hooks',
  items: unusedReturnProperties,
  total: returnPropertyCount,
  verbose,
  maxRows: MAX_ROWS,
  formatItem: (item) =>
    `${item.file}:${item.line} ${item.hookName}().${item.propertyName}`,
  verboseHint: hint
});

finishChecker({ reportOnly, hasIssues: true, reportOnlyLabel: 'unused hook symbols' });
