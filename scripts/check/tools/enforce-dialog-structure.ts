import { relative } from 'node:path';

const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
  dim: '\x1b[2m'
} as const;

const NON_ROUTE_SEGMENTS = [
  'patients-table',
  'staff-table',
  'tab-profile',
  'tab-clinic',
  'patient-header',
  'tab-patient-information',
  'tab-teeth-diagram',
  'sales-table-section',
  'dentists',
  'side-bar'
];

interface Violation {
  rule: string;
  path: string;
  message: string;
}

const violations: Violation[] = [];

function report(rule: string, path: string, message: string) {
  violations.push({ rule, path, message });
}

function normalize(path: string) {
  return path.replace(/\\/g, '/');
}

function isAllowedRouteDialogPath(path: string) {
  const normalized = normalize(path);
  const appMatch = normalized.match(
    /^src\/components\/dialogts\/pages\/_app\/([^/]+)\/([^/]+)\/.+\.(ts|tsx)$/
  );
  if (appMatch) {
    return appMatch[2] === `${appMatch[1]}-dialog`;
  }

  const pageMatch = normalized.match(
    /^src\/components\/dialogts\/pages\/([^/]+)\/([^/]+)\/.+\.(ts|tsx)$/
  );
  if (!pageMatch) {
    return false;
  }

  return pageMatch[2] === `${pageMatch[1]}-dialog`;
}

async function scanFiles(pattern: string) {
  const files: string[] = [];
  const glob = new Bun.Glob(pattern);
  for await (const file of glob.scan({ cwd: '.', onlyFiles: true })) {
    files.push(normalize(file));
  }

  return files;
}

async function checkDialogsOutsideDialogts() {
  const files = await scanFiles('src/components/**/*dialog*.{ts,tsx}');
  for (const file of files) {
    if (!file.startsWith('src/components/dialogts/')) {
      report(
        'dialogs-outside-dialogts',
        file,
        'Dialog component files must live under src/components/dialogts.'
      );
    }
  }
}

async function checkNestedRouteImports() {
  const files = await scanFiles('src/components/pages/**/*.{ts,tsx}');
  const routeDialogImportPattern =
    /from\s+['"]@\/components\/dialogts\/pages\/(?:_app\/)?[^'"]+['"]/g;

  for (const file of files) {
    const content = await Bun.file(file).text();
    if (routeDialogImportPattern.test(content)) {
      report(
        'nested-route-dialog-import',
        file,
        'Nested route components must not import route dialogs from src/components/dialogts/pages.'
      );
    }
  }
}

async function checkRouteDialogLayout() {
  const files = await scanFiles('src/components/dialogts/pages/**/*.{ts,tsx}');
  for (const file of files) {
    if (!isAllowedRouteDialogPath(file)) {
      report(
        'route-dialog-layout',
        file,
        'Route dialog files must be nested under <route>/<route>-dialog/.'
      );
    }

    const normalized = normalize(file);
    const invalidSegment = NON_ROUTE_SEGMENTS.find((segment) =>
      normalized.includes(`/${segment}/`)
    );
    if (invalidSegment) {
      report(
        'route-dialog-non-route-folder',
        file,
        `Route dialog path still uses non-route ownership folder "${invalidSegment}".`
      );
    }
  }
}

console.warn(
  `\n${COLORS.bold}Running dialog structure checks...${COLORS.reset}\n`
);

const start = performance.now();

await Promise.all([
  checkDialogsOutsideDialogts(),
  checkNestedRouteImports(),
  checkRouteDialogLayout()
]);

const duration = Math.round(performance.now() - start);

if (violations.length === 0) {
  console.warn(
    `  ${COLORS.green}✓${COLORS.reset} All dialog structure checks passed ${COLORS.dim}${duration}ms${COLORS.reset}`
  );
  process.exit(0);
}

const byRule = new Map<string, Violation[]>();
for (const violation of violations) {
  const list = byRule.get(violation.rule) ?? [];
  list.push(violation);
  byRule.set(violation.rule, list);
}

for (const [rule, ruleViolations] of byRule) {
  console.warn(
    `  ${COLORS.red}✗${COLORS.reset} ${COLORS.cyan}${rule}${COLORS.reset} ${COLORS.dim}(${ruleViolations.length} errors)${COLORS.reset}`
  );
  for (const violation of ruleViolations.slice(0, 20)) {
    console.warn(
      `    ${COLORS.red}${relative('.', violation.path)}${COLORS.reset}: ${violation.message}`
    );
  }
  if (ruleViolations.length > 20) {
    console.warn(
      `    ${COLORS.dim}... and ${ruleViolations.length - 20} more${COLORS.reset}`
    );
  }
}

console.warn(
  `\n  ${COLORS.red}${violations.length} errors${COLORS.reset} ${COLORS.dim}${duration}ms${COLORS.reset}`
);

process.exit(1);
