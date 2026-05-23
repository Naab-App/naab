import { join, normalize, relative, resolve } from 'node:path';
import { groupCounts, pluralize, sortCountEntries } from '../../summary';
import {
  filterCachedUnusedExports,
  readUnusedExportsCache
} from './unused-exports-cache';

const repoRoot = resolve('.');

export interface UnusedScopedExport {
  file: string;
  name: string;
  kind: string;
  line: number;
}

export interface ScopedUnusedReport {
  scopeLabel: string;
  pathFilter: string;
  filesScanned: number;
  unusedExportCount: number;
  unusedExports: UnusedScopedExport[];
}

export interface ScopedFindConfig {
  scopeLabel: string;
  pathFilter: string;
  globPattern?: string;
  includeTypes?: boolean;
  exportKinds?: string[];
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

async function countFilesMatching(pathFilter: string): Promise<number> {
  const normalizedFilter = pathFilter.replace(/^\/+|\/+$/g, '');
  const globPattern = normalizedFilter.startsWith('src/')
    ? `${normalizedFilter}/**/*.{ts,tsx}`
    : `src/${normalizedFilter}/**/*.{ts,tsx}`;
  const glob = new Bun.Glob(globPattern);
  let count = 0;
  for await (const _file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    if (!_file.endsWith('.d.ts')) {
      count += 1;
    }
  }
  return count;
}

export async function loadScopedUnusedExports(
  config: ScopedFindConfig
): Promise<UnusedScopedExport[]> {
  const pathFilter = config.pathFilter.replace(/^\/+|\/+$/g, '');

  if (readUnusedExportsCache()) {
    return filterCachedUnusedExports({
      pathFilter,
      includeTypes: config.includeTypes,
      exportKinds: config.exportKinds
    });
  }

  const args = [
    'bun',
    'run',
    'scripts/check/tools/find-unused-exports.ts',
    '--json',
    `--path=/${pathFilter}/`
  ];

  if (config.includeTypes) {
    args.push('--include-types');
  }

  const proc = Bun.spawn(args, {
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'inherit'
  });

  const stdout = await new Response(proc.stdout).text();
  await proc.exited;

  if (proc.exitCode !== 0 && proc.exitCode !== 1) {
    console.error(
      `find-unused-exports.ts exited with code ${proc.exitCode ?? 'unknown'}`
    );
    if (stdout.trim()) {
      console.error(stdout);
    }
    process.exit(proc.exitCode ?? 1);
  }

  let payload: {
    unused?: UnusedScopedExport[];
  };

  try {
    payload = JSON.parse(stdout) as typeof payload;
  } catch (error) {
    console.error('Failed to parse JSON from find-unused-exports.ts');
    console.error(error);
    console.error(stdout);
    process.exit(1);
  }

  const allowedKinds = new Set(
    config.exportKinds ??
      (config.includeTypes
        ? ['function', 'const', 'let', 'var', 'interface', 'type', 'enum']
        : ['function', 'const', 'let', 'var'])
  );

  return (payload.unused ?? [])
    .filter((item) => allowedKinds.has(item.kind))
    .sort(
      (left, right) =>
        left.file.localeCompare(right.file) ||
        left.line - right.line ||
        left.name.localeCompare(right.name)
    );
}

export async function buildScopedReport(
  config: ScopedFindConfig
): Promise<ScopedUnusedReport> {
  const unusedExports = await loadScopedUnusedExports(config);
  const filesScanned = await countFilesMatching(config.pathFilter);

  return {
    scopeLabel: config.scopeLabel,
    pathFilter: config.pathFilter,
    filesScanned,
    unusedExportCount: unusedExports.length,
    unusedExports
  };
}

export interface RunScopedCheckerOptions {
  config: ScopedFindConfig;
  verbose?: boolean;
  reportOnly?: boolean;
  maxRows?: number;
}

export async function runScopedUnusedChecker(
  options: RunScopedCheckerOptions
): Promise<number> {
  const report = await buildScopedReport(options.config);
  const maxRows = options.maxRows ?? 25;
  const verbose = options.verbose ?? false;
  const reportOnly = options.reportOnly ?? false;
  const unusedExports = report.unusedExports;
  const exportKinds = groupCounts(unusedExports.map((item) => item.kind));

  console.log(
    `Scanned ${report.filesScanned} files under ${report.pathFilter.replace(/^\/+|\/+$/g, '')}`
  );
  console.log(
    `Unused ${report.scopeLabel} exports: ${report.unusedExportCount}`
  );

  if (report.unusedExportCount === 0) {
    console.log();
    console.log(`No unused ${report.scopeLabel} exports found.`);
    return 0;
  }

  if (exportKinds.size > 0) {
    console.log();
    console.log('By kind:');
    for (const [kind, count] of sortCountEntries(exportKinds.entries())) {
      console.log(`- ${kind}: ${count}`);
    }
  }

  const visible = verbose ? unusedExports : unusedExports.slice(0, maxRows);
  console.log();
  console.log(
    verbose
      ? `Unused exports:`
      : `Unused exports (${visible.length} of ${report.unusedExportCount}):`
  );
  for (const item of visible) {
    console.log(`- ${item.file}:${item.line} ${item.name} [${item.kind}]`);
  }

  if (!verbose && report.unusedExportCount > maxRows) {
    console.log(
      `... ${report.unusedExportCount - maxRows} more ${pluralize(
        report.unusedExportCount - maxRows,
        'item'
      )}`
    );
  }

  if (reportOnly) {
    console.log();
    console.log(
      `Report-only mode: unused ${report.scopeLabel} exports do not fail the aggregate check.`
    );
    return 0;
  }

  return 1;
}

export function parseScopedCli(argv: string[]): {
  json: boolean;
  verbose: boolean;
  reportOnly: boolean;
  includeTypes: boolean;
} {
  return {
    json: argv.includes('--json'),
    verbose: argv.includes('--verbose'),
    reportOnly: argv.includes('--report-only'),
    includeTypes: argv.includes('--include-types')
  };
}

export async function runScopedFindCli(
  config: ScopedFindConfig,
  argv: string[]
): Promise<void> {
  const cli = parseScopedCli(argv);
  const mergedConfig: ScopedFindConfig = {
    ...config,
    includeTypes: cli.includeTypes || config.includeTypes
  };
  const report = await buildScopedReport(mergedConfig);

  if (cli.json) {
    console.log(JSON.stringify(report, null, 2));
    process.exit(report.unusedExportCount > 0 ? 1 : 0);
    return;
  }

  const exitCode = await runScopedUnusedChecker({
    config: mergedConfig,
    verbose: cli.verbose,
    reportOnly: false,
    maxRows: cli.verbose ? report.unusedExportCount : 25
  });

  process.exit(exitCode);
}
