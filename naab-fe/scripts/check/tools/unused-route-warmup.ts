import { groupCounts, pluralize, sortCountEntries } from '../summary';
import type {
  RouteWarmupIssue,
  RouteWarmupReport
} from './find-unused-route-warmup';

const MAX_KIND_ROWS = 6;
const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-unused-route-warmup.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0 && proc.exitCode !== 1) {
  console.error(
    `find-unused-route-warmup.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );
  if (stdout.trim()) {
    console.error(stdout);
  }
  process.exit(proc.exitCode ?? 1);
}

let report: RouteWarmupReport;
try {
  report = JSON.parse(stdout) as RouteWarmupReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-unused-route-warmup.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const issues = report.issues ?? [];
const byKind = groupCounts(issues.map((item) => item.kind));

console.log(
  `Checked ${report.referenceCount ?? 0} warmup references against ${report.validFullPathCount ?? 0} routes.`
);
console.log(
  `Stale warmup references: ${issues.length} across ${byKind.size} ${pluralize(byKind.size, 'kind')}`
);

if (issues.length === 0) {
  console.log();
  console.log('No stale route warmup references found.');
  process.exit(0);
}

console.log();
console.log('By kind:');
for (const [kind, count] of sortCountEntries(byKind.entries()).slice(
  0,
  MAX_KIND_ROWS
)) {
  console.log(`- ${kind}: ${count}`);
}

if (verbose) {
  console.log();
  console.log('Stale warmup references:');
  for (const issue of issues) {
    printIssue(issue);
  }
} else {
  console.log();
  console.log(
    'Run "bun run scripts/check/tools/unused-route-warmup.ts --verbose" for the full list.'
  );
  for (const issue of issues.slice(0, 5)) {
    printIssue(issue);
  }
  if (issues.length > 5) {
    console.log(`… and ${issues.length - 5} more`);
  }
}

if (reportOnly) {
  console.log();
  console.log(
    'Report-only mode: stale route warmup references do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);

function printIssue(issue: RouteWarmupIssue): void {
  console.log(
    `- ${issue.reference} [${issue.kind}] (${issue.source}:${issue.line}) — ${issue.reason}`
  );
}
