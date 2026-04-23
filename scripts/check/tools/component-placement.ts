import { formatCountBreakdown, groupCounts, pluralize } from '../summary';
import type {
  ComponentPlacementReport,
  ComponentPlacementViolation
} from './find-component-placement';

const MAX_VIOLATION_ROWS = 10;
const MAX_ROUTE_SAMPLES = 4;

const verbose = process.argv.includes('--verbose');
const strict = process.argv.includes('--strict');

const proc = Bun.spawn(
  ['bun', 'run', 'scripts/check/tools/find-component-placement.ts', '--json'],
  {
    stdout: 'pipe',
    stderr: 'inherit'
  }
);

const stdout = await new Response(proc.stdout).text();
await proc.exited;

if (proc.exitCode !== 0) {
  console.error(
    `find-component-placement.ts exited with code ${proc.exitCode ?? 'unknown'}`
  );

  if (stdout.trim()) {
    console.error(stdout);
  }

  process.exit(proc.exitCode ?? 1);
}

let report: ComponentPlacementReport;

try {
  report = JSON.parse(stdout) as ComponentPlacementReport;
} catch (error) {
  console.error('Failed to parse JSON output from find-component-placement.ts');
  console.error(error);
  console.error(stdout);
  process.exit(1);
}

const violations = report.violations ?? [];
const byRule = groupCounts(violations.map((violation) => violation.rule));

console.warn(
  `Leaf routes: ${report.leafRoutes.length} | reachable components: ${report.components.length}`
);
console.warn(
  `Placement violations: ${violations.length} across ${byRule.size} ${pluralize(byRule.size, 'rule')}`
);

if (violations.length === 0) {
  console.warn();
  console.warn('No component placement violations found.');
  process.exit(0);
}

console.warn();
console.warn(`By rule: ${formatCountBreakdown(byRule.entries(), 4)}`);

const orderedRules = [
  'pages-used-multi-route',
  'common-used-single-route'
] as const;

for (const rule of orderedRules) {
  const ruleViolations = violations
    .filter((violation) => violation.rule === rule)
    .sort(
      (left, right) =>
        right.routeCount - left.routeCount ||
        left.file.localeCompare(right.file)
    );

  if (ruleViolations.length === 0) {
    continue;
  }

  console.warn();
  console.warn(`${rule} (${ruleViolations.length}):`);

  const visibleViolations = verbose
    ? ruleViolations
    : ruleViolations.slice(0, MAX_VIOLATION_ROWS);

  for (const violation of visibleViolations) {
    console.warn(formatViolationRow(violation));
  }

  if (!verbose && ruleViolations.length > MAX_VIOLATION_ROWS) {
    console.warn(
      `- ... and ${ruleViolations.length - MAX_VIOLATION_ROWS} more`
    );
  }
}

console.warn();

if (strict) {
  process.exit(1);
}

console.warn(
  'Report-only mode: run "bun run scripts/check/tools/component-placement.ts --strict" to fail on these violations.'
);

function formatViolationRow(violation: ComponentPlacementViolation): string {
  const visibleRoutes = violation.routePaths.slice(0, MAX_ROUTE_SAMPLES);
  const hiddenRouteCount = Math.max(
    0,
    violation.routePaths.length - visibleRoutes.length
  );
  const routesSuffix =
    visibleRoutes.length > 0
      ? ` -> ${visibleRoutes.join(', ')}${hiddenRouteCount > 0 ? ` (+${hiddenRouteCount} more)` : ''}`
      : '';

  return `- ${violation.file} [${violation.bucket}] (${violation.routeCount} ${pluralize(violation.routeCount, 'route')})${routesSuffix}`;
}
