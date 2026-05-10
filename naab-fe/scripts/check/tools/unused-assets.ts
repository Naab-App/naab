import { groupCounts, pluralize, sortCountEntries } from '../summary';

interface UnusedAsset {
  file: string;
  category: string;
  scope: string;
  isMockup: boolean;
}

interface AssetReport {
  totalAssets?: number;
  unusedCount?: number;
  unused?: UnusedAsset[];
}

const MAX_SCOPE_ROWS = 6;
const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-unused-assets.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0) {
  console.error(
    `find-unused-assets.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );
  if (stdout.trim()) {
    console.error(stdout);
  }
  process.exit(proc.exitCode ?? 1);
}

let report: AssetReport;
try {
  report = JSON.parse(stdout) as AssetReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-unused-assets.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const unused = report.unused ?? [];
const totalAssets = report.totalAssets ?? 0;
const byCategory = groupCounts(unused.map((item) => item.category));
const byScope = groupCounts(unused.map((item) => item.scope));
const mockupCount = unused.filter((item) => item.isMockup).length;

console.log(`Scanned ${totalAssets} asset files.`);
console.log(
  `Unused assets: ${unused.length} across ${byScope.size} ${pluralize(byScope.size, 'scope')}`
);

if (unused.length === 0) {
  console.log();
  console.log('No unused assets found.');
  process.exit(0);
}

console.log();
console.log('By category:');
for (const [category, count] of sortCountEntries(byCategory.entries())) {
  console.log(`- ${category}: ${count}`);
}

console.log();
console.log('By scope:');
for (const [scope, count] of sortCountEntries(byScope.entries()).slice(
  0,
  MAX_SCOPE_ROWS
)) {
  console.log(`- ${scope}: ${count}`);
}

if (mockupCount > 0) {
  console.log();
  console.log(`Mockup assets flagged: ${mockupCount}`);
}

if (verbose) {
  console.log();
  console.log('Unused assets:');
  for (const item of unused) {
    const tag = item.isMockup ? ' [mockup]' : '';
    console.log(`- ${item.file} [${item.scope}/${item.category}]${tag}`);
  }
} else {
  console.log();
  console.log(
    'Run "bun run scripts/check/tools/unused-assets.ts --verbose" for the full asset list.'
  );
}

if (reportOnly) {
  console.log();
  console.log(
    'Report-only mode: unused assets do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
