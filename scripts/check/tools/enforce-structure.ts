import { basename, dirname, join, relative } from 'node:path';

const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  dim: '\x1b[2m',
  bold: '\x1b[1m'
} as const;

interface Violation {
  rule: string;
  path: string;
  message: string;
  severity: 'error' | 'warn';
}

const violations: Violation[] = [];

function report(
  rule: string,
  path: string,
  message: string,
  severity: 'error' | 'warn' = 'error'
) {
  violations.push({ rule, path, message, severity });
}

const IGNORE_PATTERNS = [
  'node_modules',
  'routeTree.gen',
  '@types/generated',
  'tsc-trace',
  '.opencode',
  '.github/skills',
  'dist'
];

const FILENAME_WHITELIST = new Set(['routeTree.gen.ts', 'vite-env.d.ts']);

const FILENAME_PREFIX_WHITELIST = ['__root', '_app', '_auth'];

function shouldIgnore(path: string): boolean {
  return IGNORE_PATTERNS.some((p) => path.includes(p));
}

function isRouteFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');

  return normalized.includes('src/routes/');
}

async function globFiles(pattern: string): Promise<string[]> {
  const glob = new Bun.Glob(pattern);
  const files: string[] = [];
  for await (const path of glob.scan({ cwd: '.', onlyFiles: true })) {
    if (!shouldIgnore(path)) files.push(path);
  }

  return files;
}

async function globDirs(pattern: string): Promise<string[]> {
  const glob = new Bun.Glob(pattern);
  const dirs = new Set<string>();
  for await (const path of glob.scan({ cwd: '.', onlyFiles: true })) {
    if (!shouldIgnore(path)) {
      dirs.add(dirname(path));
    }
  }

  return [...dirs];
}

async function checkKebabCaseFilenames() {
  const files = await globFiles('src/**/*.{ts,tsx}');
  const kebabPattern = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z]+)*\.(ts|tsx)$/;

  for (const file of files) {
    const name = basename(file);

    if (FILENAME_WHITELIST.has(name)) continue;
    if (FILENAME_PREFIX_WHITELIST.some((prefix) => name.startsWith(prefix)))
      continue;
    if (name.endsWith('.d.ts')) continue;
    if (name.startsWith('$')) continue;
    if (isRouteFile(file)) continue;

    if (!kebabPattern.test(name)) {
      report(
        'filename-kebab-case',
        file,
        `Filename "${name}" is not kebab-case`
      );
    }
  }
}

async function checkIndexFiles() {
  const componentDirs = [
    'src/components/pages',
    'src/components/common',
    'src/components/core',
    'src/hooks/pages',
    'src/hooks/common',
    'src/hooks/core'
  ];

  for (const baseDir of componentDirs) {
    const allFiles = await globFiles(`${baseDir}/**/*.{ts,tsx}`);
    const dirFileCount = new Map<string, number>();

    for (const file of allFiles) {
      const dir = dirname(file);
      if (dir === baseDir) continue;

      const name = basename(file);
      if (name === 'index.ts' || name === 'index.tsx') continue;

      dirFileCount.set(dir, (dirFileCount.get(dir) ?? 0) + 1);
    }

    for (const [dir, count] of dirFileCount) {
      if (count < 2) continue;

      const indexPath = join(dir, 'index.ts');
      const indexExists = await Bun.file(indexPath).exists();
      const indexTsxExists = await Bun.file(join(dir, 'index.tsx')).exists();

      if (!indexExists && !indexTsxExists) {
        report(
          'missing-index-file',
          dir,
          `Folder has ${count} files but no index.ts barrel export`,
          'warn'
        );
      }
    }
  }
}

async function checkApiDomainCompleteness() {
  const apiDirs = await globDirs('src/api/*/*.ts');
  const domainDirs = new Set<string>();

  for (const dir of apiDirs) {
    if (dir.startsWith('src/api/') || dir.startsWith('src\\api\\')) {
      const parts = dir.replace(/\\/g, '/').split('/');
      if (parts.length >= 3) {
        domainDirs.add(parts.slice(0, 3).join('/'));
      }
    }
  }

  const requiredFiles = ['index.ts', 'hooks.ts', 'requests.ts'];
  const SKIP_DOMAINS = new Set(['common']);

  for (const domainDir of domainDirs) {
    const domainName = basename(domainDir);
    if (SKIP_DOMAINS.has(domainName)) continue;

    for (const requiredFile of requiredFiles) {
      const filePath = join(domainDir, requiredFile);
      const exists = await Bun.file(filePath).exists();
      if (!exists) {
        report(
          'api-domain-completeness',
          domainDir,
          `Missing required file "${requiredFile}" in API domain "${domainName}"`
        );
      }
    }
  }
}

async function checkDeepImports() {
  const files = await globFiles('src/**/*.{ts,tsx}');
  const deepImportPattern =
    /from\s+['"]@\/(components|hooks)\/(pages|common|core)\/([^'"]+)['"]/g;

  for (const file of files) {
    const content = await Bun.file(file).text();
    let match;
    deepImportPattern.lastIndex = 0;

    for (const line of content.split('\n')) {
      deepImportPattern.lastIndex = 0;
      match = deepImportPattern.exec(line);
      if (!match) continue;

      const importPath = match[3];
      const segments = importPath.split('/').filter(Boolean);

      if (segments.length > 2) {
        const lastSegment = segments[segments.length - 1];
        if (
          lastSegment.includes('.') ||
          (!lastSegment.startsWith('index') && segments.length > 2)
        ) {
          const folderPath = `@/${match[1]}/${match[2]}/${segments.slice(0, 2).join('/')}`;
          report(
            'no-deep-imports',
            file,
            `Deep import detected: "${match[0].replace('from ', '')}". Import from the folder index instead: "${folderPath}"`,
            'warn'
          );
        }
      }
    }
  }
}

async function checkLazyRoutes() {
  const routeFiles = await globFiles('src/routes/**/*.tsx');
  const LAYOUT_PATTERN = /(?:^|[\\/])(?:__root|_[a-z]+)\.tsx$/;

  for (const file of routeFiles) {
    if (LAYOUT_PATTERN.test(file)) continue;

    const content = await Bun.file(file).text();

    const hasComponent = /component\s*:/.test(content);
    if (!hasComponent) continue;

    const hasLazy =
      /lazyRouteComponent/.test(content) || /lazy\s*\(/.test(content);
    if (!hasLazy) {
      report(
        'lazy-route-loading',
        file,
        'Route component should use lazyRouteComponent() or lazy() for code splitting'
      );
    }
  }
}

async function checkArbitraryTailwindValues() {
  const files = await globFiles('src/**/*.{tsx,ts}');
  const arbitraryPattern = /(?:^|[\s"'`])([a-z][a-z0-9-]*)-\[([^\]]+)\]/g;

  const SELECTOR_PREFIXES = new Set([
    'group-data',
    'group-has',
    'has',
    'data',
    'aria',
    'supports',
    'peer-data',
    'peer-has',
    'not',
    'in',
    'where',
    'is'
  ]);

  const CSS_FUNCTION_PREFIXES = [
    'calc(',
    'var(',
    'env(',
    'min(',
    'max(',
    'clamp(',
    'url(',
    'color-mix(',
    'rgba(',
    'rgb(',
    'hsl('
  ];

  for (const file of files) {
    const content = await Bun.file(file).text();

    for (const line of content.split('\n')) {
      if (!line.includes('-[')) continue;
      if (
        !line.includes('class') &&
        !line.includes('cn(') &&
        !line.includes('cva(') &&
        !line.includes('clsx(') &&
        !line.includes('twMerge(')
      )
        continue;

      arbitraryPattern.lastIndex = 0;
      let match;
      while ((match = arbitraryPattern.exec(line)) !== null) {
        const prefix = match[1];
        const value = match[2];

        if (SELECTOR_PREFIXES.has(prefix)) continue;
        if (prefix.startsWith('group-') || prefix.startsWith('peer-')) continue;
        if (prefix === '&') continue;

        if (CSS_FUNCTION_PREFIXES.some((fn) => value.startsWith(fn))) continue;

        if (value.startsWith("'") || value.startsWith('"')) continue;
        if (/^[.#&>~+]/.test(value)) continue;
        if (value.includes('data-') || value.includes('aria-')) continue;
        if (value.includes("class*='")) continue;
        if (value.includes('var(--')) continue;

        if (/^-?\d/.test(value)) {
          report(
            'no-arbitrary-tailwind',
            file,
            `Arbitrary Tailwind value "${prefix}-[${value}]" found. Prefer design tokens.`,
            'warn'
          );
        }
      }
    }
  }
}

console.warn(`\n${COLORS.bold}Running structure checks...${COLORS.reset}\n`);

const start = performance.now();

await Promise.all([
  checkKebabCaseFilenames(),
  checkIndexFiles(),
  checkApiDomainCompleteness(),
  checkDeepImports(),
  checkLazyRoutes(),
  checkArbitraryTailwindValues()
]);

const duration = Math.round(performance.now() - start);

if (violations.length === 0) {
  console.warn(
    `  ${COLORS.green}✓${COLORS.reset} All structure checks passed ${COLORS.dim}${duration}ms${COLORS.reset}`
  );
  process.exit(0);
} else {
  const errors = violations.filter((v) => v.severity === 'error');
  const warnings = violations.filter((v) => v.severity === 'warn');

  const byRule = new Map<string, Violation[]>();
  for (const v of violations) {
    const list = byRule.get(v.rule) ?? [];
    list.push(v);
    byRule.set(v.rule, list);
  }

  for (const [rule, ruleViolations] of byRule) {
    const severity = ruleViolations[0].severity;
    const icon = severity === 'error' ? `${COLORS.red}✗` : `${COLORS.yellow}⚠`;
    const color = severity === 'error' ? COLORS.red : COLORS.yellow;

    console.warn(
      `  ${icon}${COLORS.reset} ${COLORS.cyan}${rule}${COLORS.reset} ${COLORS.dim}(${ruleViolations.length} ${severity === 'error' ? 'errors' : 'warnings'})${COLORS.reset}`
    );
    for (const v of ruleViolations.slice(0, 10)) {
      console.warn(
        `    ${color}${relative('.', v.path)}${COLORS.reset}: ${v.message}`
      );
    }
    if (ruleViolations.length > 10) {
      console.warn(
        `    ${COLORS.dim}... and ${ruleViolations.length - 10} more${COLORS.reset}`
      );
    }
  }

  console.warn(
    `\n  ${errors.length > 0 ? COLORS.red : COLORS.yellow}${errors.length} errors, ${warnings.length} warnings${COLORS.reset} ${COLORS.dim}${duration}ms${COLORS.reset}`
  );

  process.exit(errors.length > 0 ? 1 : 0);
}
