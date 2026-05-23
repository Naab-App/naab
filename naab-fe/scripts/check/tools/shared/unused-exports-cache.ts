import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { findNodeModulesDir } from './source-entry-patterns';

export const UNUSED_EXPORTS_CACHE_ENV = 'NAAB_UNUSED_EXPORTS_CACHE';

export interface CachedUnusedExport {
  file: string;
  name: string;
  kind: string;
  line: number;
}

export interface UnusedExportsCacheReport {
  totalFiles?: number;
  totalExports?: number;
  unusedCount?: number;
  byKind?: Record<string, number>;
  unused?: CachedUnusedExport[];
}

const DEFAULT_EXPORT_KINDS = ['function', 'const', 'let', 'var'] as const;
const EXPORT_KINDS_WITH_TYPES = [
  ...DEFAULT_EXPORT_KINDS,
  'interface',
  'type',
  'enum'
] as const;

function cacheFilePath(): string {
  const repoRoot = resolve('.');
  const cacheDir = join(findNodeModulesDir(repoRoot), '.cache');
  return join(cacheDir, 'unused-exports.json');
}

export function getUnusedExportsCachePath(): string | null {
  return process.env[UNUSED_EXPORTS_CACHE_ENV] ?? null;
}

export async function writeUnusedExportsCache(): Promise<string> {
  const outputPath = cacheFilePath();
  mkdirSync(dirname(outputPath), { recursive: true });

  const proc = Bun.spawn(
    ['bun', 'run', 'scripts/check/tools/find-unused-exports.ts', '--json'],
    {
      cwd: resolve('.'),
      stdout: 'pipe',
      stderr: 'inherit'
    }
  );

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

  writeFileSync(outputPath, stdout, 'utf8');
  process.env[UNUSED_EXPORTS_CACHE_ENV] = outputPath;

  return outputPath;
}

export function readUnusedExportsCache(): UnusedExportsCacheReport | null {
  const cachePath = getUnusedExportsCachePath();

  if (!cachePath || !existsSync(cachePath)) {
    return null;
  }

  try {
    return JSON.parse(readFileSync(cachePath, 'utf8')) as UnusedExportsCacheReport;
  } catch {
    return null;
  }
}

export function filterCachedUnusedExports(options: {
  pathFilter: string;
  includeTypes?: boolean;
  exportKinds?: string[];
}): CachedUnusedExport[] {
  const report = readUnusedExportsCache();

  if (!report) {
    return [];
  }

  const normalizedFilter = `/${options.pathFilter.replace(/^\/+|\/+$/g, '')}/`;
  const allowedKinds = new Set(
    options.exportKinds ??
      (options.includeTypes ? EXPORT_KINDS_WITH_TYPES : DEFAULT_EXPORT_KINDS)
  );

  return (report.unused ?? [])
    .filter(
      (item) =>
        allowedKinds.has(item.kind) &&
        `/${item.file.replaceAll('\\', '/')}/`.includes(normalizedFilter)
    )
    .sort(
      (left, right) =>
        left.file.localeCompare(right.file) ||
        left.line - right.line ||
        left.name.localeCompare(right.name)
    );
}

export async function loadUnusedExportsPayload(): Promise<UnusedExportsCacheReport> {
  const cached = readUnusedExportsCache();

  if (cached) {
    return cached;
  }

  const proc = Bun.spawn(
    ['bun', 'run', 'scripts/check/tools/find-unused-exports.ts', '--json'],
    {
      cwd: resolve('.'),
      stdout: 'pipe',
      stderr: 'inherit'
    }
  );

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

  try {
    return JSON.parse(stdout) as UnusedExportsCacheReport;
  } catch (error) {
    console.error('Failed to parse JSON from find-unused-exports.ts');
    console.error(error);
    console.error(stdout);
    process.exit(1);
  }
}
