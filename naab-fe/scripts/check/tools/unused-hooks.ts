import { groupCounts, pluralize, sortCountEntries } from '../summary';

interface UnusedHookExport {
  file: string;
  name: string;
  kind: string;
  line: number;
}

interface UnusedHookLocalFunction {
  file: string;
  name: string;
  line: number;
}

interface UnusedHookReturnProperty {
  file: string;
  hookName: string;
  propertyName: string;
  line: number;
}

interface HooksReport {
  hookFilesScanned?: number;
  unusedExportCount?: number;
  unusedLocalFunctionCount?: number;
  unusedReturnPropertyCount?: number;
  unusedExports?: UnusedHookExport[];
  unusedLocalFunctions?: UnusedHookLocalFunction[];
  unusedReturnProperties?: UnusedHookReturnProperty[];
}

const MAX_ROWS = 25;
const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-unused-hooks.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

let report: HooksReport;
try {
  report = JSON.parse(stdout) as HooksReport;
} catch (error) {
  if (proc.exitCode !== 0) {
    console.error(
      `find-unused-hooks.ts exited with code ${proc.exitCode ?? 'unknown'}`
    );
  }
  console.error('Failed to parse JSON output from find-unused-hooks.ts');
  console.error(error);
  console.error(stdout);
  process.exit(proc.exitCode ?? 1);
}

if (proc.exitCode !== 0 && proc.exitCode !== 1) {
  process.exit(proc.exitCode ?? 1);
}

const unusedExports = report.unusedExports ?? [];
const unusedLocalFunctions = report.unusedLocalFunctions ?? [];
const unusedReturnProperties = report.unusedReturnProperties ?? [];
const exportCount = report.unusedExportCount ?? unusedExports.length;
const localFunctionCount =
  report.unusedLocalFunctionCount ?? unusedLocalFunctions.length;
const returnPropertyCount =
  report.unusedReturnPropertyCount ?? unusedReturnProperties.length;
const totalIssues = exportCount + localFunctionCount + returnPropertyCount;
const hookFilesScanned = report.hookFilesScanned ?? 0;

const exportKinds = groupCounts(unusedExports.map((item) => item.kind));

console.log(`Scanned ${hookFilesScanned} hook files under src/hooks`);
console.log(
  `Unused hook symbols: ${totalIssues} (${exportCount} ${pluralize(exportCount, 'export')}, ${localFunctionCount} local ${pluralize(localFunctionCount, 'function')}, ${returnPropertyCount} return ${pluralize(returnPropertyCount, 'property', 'properties')})`
);

if (totalIssues === 0) {
  console.log();
  console.log('No unused hook symbols found.');
  process.exit(0);
}

if (exportKinds.size > 0) {
  console.log();
  console.log('Unused exports by kind:');
  for (const [kind, count] of sortCountEntries(exportKinds.entries())) {
    console.log(`- ${kind}: ${count}`);
  }
}

function printSection<T>(
  title: string,
  items: T[],
  total: number,
  formatItem: (item: T) => string
): void {
  if (total === 0) {
    return;
  }

  const visible = verbose ? items : items.slice(0, MAX_ROWS);
  console.log();
  console.log(
    verbose ? `${title}:` : `${title} (${visible.length} of ${total}):`
  );
  for (const item of visible) {
    console.log(`- ${formatItem(item)}`);
  }
  if (!verbose && total > MAX_ROWS) {
    console.log(
      `... ${total - MAX_ROWS} more ${pluralize(total - MAX_ROWS, 'item')}`
    );
    console.log(
      'Run "bun run scripts/check/tools/unused-hooks.ts --verbose" for the full list.'
    );
  }
}

printSection('Unused exports in hook files', unusedExports, exportCount, (item) =>
  `${item.file}:${item.line} ${item.name} [${item.kind}]`
);
printSection(
  'Unused module-level functions in hook files',
  unusedLocalFunctions,
  localFunctionCount,
  (item) => `${item.file}:${item.line} ${item.name}()`
);
printSection(
  'Unused return properties from hooks',
  unusedReturnProperties,
  returnPropertyCount,
  (item) => `${item.file}:${item.line} ${item.hookName}().${item.propertyName}`
);

if (reportOnly) {
  console.log();
  console.log(
    'Report-only mode: unused hook symbols do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
