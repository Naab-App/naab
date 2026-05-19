import { pluralize } from '../summary';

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
const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-unused-permissions.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

let report: PermissionsReport;
try {
  report = JSON.parse(stdout) as PermissionsReport;
} catch (error) {
  if (proc.exitCode !== 0) {
    console.error(
      `find-unused-permissions.ts exited with code ${proc.exitCode ?? 'unknown'}`
    );
  }
  console.error('Failed to parse JSON output from find-unused-permissions.ts');
  console.error(error);
  console.error(stdout);
  process.exit(proc.exitCode ?? 1);
}

if (proc.exitCode !== 0 && proc.exitCode !== 1) {
  process.exit(proc.exitCode ?? 1);
}

const unused = report.unused ?? [];
const permissionCount = report.permissionCount ?? 0;
const filesScanned = report.filesScanned ?? 0;
const usedCount = report.usedCount ?? permissionCount - unused.length;
const unusedCount = report.unusedCount ?? unused.length;
const permissionsFile = report.permissionsFile ?? 'src/constants/core/permissions.ts';

console.log(`Scanned ${filesScanned} files under src`);
console.log(
  `Permission constants: ${permissionCount} total, ${usedCount} used, ${unusedCount} unused`
);

if (unusedCount === 0) {
  console.log();
  console.log('No unused permission constants found.');
  process.exit(0);
}

const visible = verbose ? unused : unused.slice(0, MAX_ROWS);

console.log();
console.log(
  verbose
    ? 'Unused permission constants:'
    : `Unused permission constants (${visible.length} of ${unusedCount}):`
);

for (const item of visible) {
  console.log(
    `- ${item.key} (${item.value}) at ${permissionsFile}:${item.line}`
  );
}

if (!verbose && unusedCount > MAX_ROWS) {
  console.log(
    `... ${unusedCount - MAX_ROWS} more ${pluralize(unusedCount - MAX_ROWS, 'permission')}`
  );
  console.log(
    'Run "bun run scripts/check/tools/unused-permissions.ts --verbose" for the full list.'
  );
}

if (reportOnly) {
  console.log();
  console.log(
    'Report-only mode: unused permission constants do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
