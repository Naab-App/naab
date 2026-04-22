import { basename, dirname, join } from 'node:path';
import {
  createScriptCommand,
  formatRelative,
  type Task
} from './helpers';

interface Violation {
  rule: string;
  path: string;
  message: string;
  severity: 'error' | 'warn';
}

const violations: Violation[] = [];

const IGNORE_PATTERNS = [
  'node_modules',
  'routeTree.gen',
  '@types/generated',
  'tsc-trace',
  '.opencode',
  '.github/skills',
  'dist'
] as const;

const FILENAME_WHITELIST = new Set(['routeTree.gen.ts', 'vite-env.d.ts']);
const FILENAME_PREFIX_WHITELIST = ['__root', '_app', '_auth'];

export function buildStructureTasks(): Task[] {
  return [
    {
      label: 'structure',
      cmd: createScriptCommand('structure.ts'),
      group: 'structure'
    }
  ];
}

function report(
  rule: string,
  path: string,
  message: string,
  severity: 'error' | 'warn' = 'error'
): void {
  violations.push({ rule, path, message, severity });
}

function shouldIgnore(path: string): boolean {
  return IGNORE_PATTERNS.some((pattern) => path.includes(pattern));
}

function isRouteFile(filePath: string): boolean {
  return filePath.replace(/\\/g, '/').includes('src/routes/');
}

async function globFiles(pattern: string): Promise<string[]> {
  const glob = new Bun.Glob(pattern);
  const files: string[] = [];

  for await (const path of glob.scan({ cwd: '.', onlyFiles: true })) {
    if (!shouldIgnore(path)) {
      files.push(path);
    }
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

async function checkKebabCaseFilenames(): Promise<void> {
  const files = await globFiles('src/**/*.{ts,tsx}');
  const kebabPattern = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z]+)*\.(ts|tsx)$/;

  for (const file of files) {
    const name = basename(file);

    if (FILENAME_WHITELIST.has(name)) continue;
    if (FILENAME_PREFIX_WHITELIST.some((prefix) => name.startsWith(prefix))) {
      continue;
    }
    if (name.endsWith('.d.ts')) continue;
    if (name.startsWith('$')) continue;
    if (isRouteFile(file)) continue;

    if (!kebabPattern.test(name)) {
      report(
        'filename-kebab-case',
        file,
        `Filename "${name}" is not kebab-case.`
      );
    }
  }
}

async function checkIndexFiles(): Promise<void> {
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

      const indexTsExists = await Bun.file(join(dir, 'index.ts')).exists();
      const indexTsxExists = await Bun.file(join(dir, 'index.tsx')).exists();

      if (!indexTsExists && !indexTsxExists) {
        report(
          'missing-index-file',
          dir,
          `Folder has ${count} files but no index.ts or index.tsx barrel export.`,
          'warn'
        );
      }
    }
  }
}

async function checkApiDomainCompleteness(): Promise<void> {
  const apiDirs = await globDirs('src/api/*/*.ts');
  const domainDirs = new Set<string>();
  const requiredFiles = ['index.ts', 'hooks.ts', 'requests.ts'];
  const skippedDomains = new Set(['common']);

  for (const dir of apiDirs) {
    const normalizedDir = dir.replaceAll('\\', '/');
    if (!normalizedDir.startsWith('src/api/')) {
      continue;
    }

    const parts = normalizedDir.split('/');
    if (parts.length >= 3) {
      domainDirs.add(parts.slice(0, 3).join('/'));
    }
  }

  for (const domainDir of domainDirs) {
    const domainName = basename(domainDir);
    if (skippedDomains.has(domainName)) {
      continue;
    }

    for (const requiredFile of requiredFiles) {
      const filePath = join(domainDir, requiredFile);
      const exists = await Bun.file(filePath).exists();
      if (!exists) {
        report(
          'api-domain-completeness',
          domainDir,
          `Missing required file "${requiredFile}" in API domain "${domainName}".`
        );
      }
    }
  }
}

async function checkDeepImports(): Promise<void> {
  const files = await globFiles('src/**/*.{ts,tsx}');
  const deepImportPattern =
    /from\s+['"]@\/(components|hooks)\/(pages|common|core)\/([^'"]+)['"]/g;

  for (const file of files) {
    const content = await Bun.file(file).text();

    for (const line of content.split('\n')) {
      deepImportPattern.lastIndex = 0;
      const match = deepImportPattern.exec(line);
      if (!match) {
        continue;
      }

      const segments = match[3].split('/').filter(Boolean);
      if (segments.length <= 2) {
        continue;
      }

      const folderPath = `@/${match[1]}/${match[2]}/${segments.slice(0, 2).join('/')}`;
      report(
        'no-deep-imports',
        file,
        `Deep import detected: "${match[0].replace('from ', '')}". Import from "${folderPath}" instead.`,
        'warn'
      );
    }
  }
}

async function checkLazyRoutes(): Promise<void> {
  const routeFiles = await globFiles('src/routes/**/*.tsx');
  const layoutPattern = /(?:^|[\\/])(?:__root|_[a-z]+)\.tsx$/;

  for (const file of routeFiles) {
    if (layoutPattern.test(file)) continue;

    const content = await Bun.file(file).text();
    if (!/component\s*:/.test(content)) {
      continue;
    }

    const hasLazy =
      /lazyRouteComponent/.test(content) || /lazy\s*\(/.test(content);
    if (!hasLazy) {
      report(
        'lazy-route-loading',
        file,
        'Route component should use lazyRouteComponent() or lazy() for code splitting.'
      );
    }
  }
}

async function checkArbitraryTailwindValues(): Promise<void> {
  const files = await globFiles('src/**/*.{ts,tsx}');
  const arbitraryPattern = /(?:^|[\s"'`])([a-z][a-z0-9-]*)-\[([^\]]+)\]/g;

  const selectorPrefixes = new Set([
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

  const cssFunctionPrefixes = [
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
      ) {
        continue;
      }

      arbitraryPattern.lastIndex = 0;
      let match: RegExpExecArray | null = null;

      while ((match = arbitraryPattern.exec(line)) !== null) {
        const prefix = match[1];
        const value = match[2];

        if (selectorPrefixes.has(prefix)) continue;
        if (prefix.startsWith('group-') || prefix.startsWith('peer-')) continue;
        if (prefix === '&') continue;
        if (cssFunctionPrefixes.some((fn) => value.startsWith(fn))) continue;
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

async function main(): Promise<void> {
  await Promise.all([
    checkKebabCaseFilenames(),
    checkIndexFiles(),
    checkApiDomainCompleteness(),
    checkDeepImports(),
    checkLazyRoutes(),
    checkArbitraryTailwindValues()
  ]);

  if (violations.length === 0) {
    console.log('Structure OK: all checks passed.');
    process.exit(0);
  }

  const errors = violations.filter((violation) => violation.severity === 'error');
  const warnings = violations.filter((violation) => violation.severity === 'warn');

  const byRule = new Map<string, Violation[]>();
  for (const violation of violations) {
    const existing = byRule.get(violation.rule) ?? [];
    existing.push(violation);
    byRule.set(violation.rule, existing);
  }

  for (const [rule, ruleViolations] of byRule) {
    const severity = ruleViolations[0].severity;
    console.log(`${rule} (${ruleViolations.length} ${severity}):`);

    for (const violation of ruleViolations.slice(0, 10)) {
      console.log(`- ${formatRelative(violation.path)}: ${violation.message}`);
    }

    if (ruleViolations.length > 10) {
      console.log(`- ... and ${ruleViolations.length - 10} more`);
    }

    console.log();
  }

  console.log(
    `Structure failed: ${errors.length} error(s), ${warnings.length} warning(s).`
  );
  process.exit(errors.length > 0 ? 1 : 0);
}

if (import.meta.main) {
  await main();
}
