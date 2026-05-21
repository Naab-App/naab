import { groupCounts, pluralize, sortCountEntries } from '../summary';
import {
  finishChecker,
  loadChildJsonReport,
  parseCheckerArgv
} from './shared/child-json-report';
import type {
  RouteWarmupIssue,
  RouteWarmupReport
} from './find-unused-route-warmup';

const MAX_KIND_ROWS = 6;
const { verbose, reportOnly } = parseCheckerArgv();
const { report } = await loadChildJsonReport<RouteWarmupReport>(
  'scripts/check/tools/find-unused-route-warmup.ts'
);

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
  finishChecker({
    reportOnly,
    hasIssues: false,
    reportOnlyLabel: 'stale route warmup references'
  });
}

console.log();
console.log('By kind:');
for (const [kind, count] of sortCountEntries(byKind.entries()).slice(0, MAX_KIND_ROWS)) {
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

finishChecker({
  reportOnly,
  hasIssues: true,
  reportOnlyLabel: 'stale route warmup references'
});

function printIssue(issue: RouteWarmupIssue): void {
  console.log(
    `- ${issue.reference} [${issue.kind}] (${issue.source}:${issue.line}) — ${issue.reason}`
  );
}
