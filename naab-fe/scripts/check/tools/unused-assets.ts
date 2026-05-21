import { groupCounts, sortCountEntries } from '../summary';
import {
  finishChecker,
  loadChildJsonReport,
  parseCheckerArgv
} from './shared/child-json-report';

interface UnusedAsset {
  file: string;
  category: string;
  scope: string;
  isMockup: boolean;
}

interface AssetReport {
  totalAssets?: number;
  unused?: UnusedAsset[];
}

const MAX_SCOPE_ROWS = 6;
const { verbose, reportOnly } = parseCheckerArgv();
const { report } = await loadChildJsonReport<AssetReport>(
  'scripts/check/tools/find-unused-assets.ts',
  { allowExitCode1: false }
);

const unused = report.unused ?? [];
const byCategory = groupCounts(unused.map((item) => item.category));
const byScope = groupCounts(unused.map((item) => item.scope));
const mockupCount = unused.filter((item) => item.isMockup).length;

console.log(`Scanned ${report.totalAssets ?? 0} asset files.`);
console.log(`Unused assets: ${unused.length}`);

if (unused.length === 0) {
  console.log();
  console.log('No unused assets found.');
  finishChecker({ reportOnly, hasIssues: false, reportOnlyLabel: 'unused assets' });
}

console.log();
console.log('By category:');
for (const [category, count] of sortCountEntries(byCategory.entries())) {
  console.log(`- ${category}: ${count}`);
}

console.log();
console.log('By scope:');
for (const [scope, count] of sortCountEntries(byScope.entries()).slice(0, MAX_SCOPE_ROWS)) {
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

finishChecker({ reportOnly, hasIssues: true, reportOnlyLabel: 'unused assets' });
