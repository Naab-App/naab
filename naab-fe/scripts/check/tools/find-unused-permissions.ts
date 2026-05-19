import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, relative, resolve } from 'node:path';
import { PERMISSIONS } from '../../../src/constants/core/permissions.ts';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const permissionsFile = normalize(join(srcRoot, 'constants', 'core', 'permissions.ts'));

const ROUTE_PERMISSION_MAPPING_FILES = [
  normalize(join(srcRoot, 'constants', 'core', 'route-config.ts')),
  normalize(join(srcRoot, 'constants', 'core', 'route-permissions.ts'))
] as const;

const SCAN_EXTENSIONS = new Set(['.ts', '.tsx']);
const IGNORED_SEGMENTS = [
  '/node_modules/',
  '/dist/',
  '/.git/',
  '/build/',
  '/.cache/',
  '/coverage/',
  '/.vite/'
] as const;

const PERMISSION_PROPERTY_REGEX = /\bPERMISSIONS\.([A-Z][A-Z0-9_]*)\b/g;
const PERMISSION_STRING_REGEX = /['"]([a-z][a-z0-9_]*:[a-z][a-z0-9_]*)['"]/g;

interface PermissionDefinition {
  key: string;
  value: string;
  line: number;
}

interface CliOptions {
  json: boolean;
  verbose: boolean;
}

interface UnusedPermission {
  key: string;
  value: string;
  line: number;
}

interface UnusedPermissionsReport {
  permissionsFile: string;
  routePermissionMappingFiles: string[];
  permissionCount: number;
  filesScanned: number;
  usedCount: number;
  unusedCount: number;
  unused: UnusedPermission[];
}

function parseCliArgs(argv: string[]): CliOptions {
  return {
    json: argv.includes('--json'),
    verbose: argv.includes('--verbose')
  };
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function isIgnoredPath(filePath: string): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return IGNORED_SEGMENTS.some((segment) => normalized.includes(segment));
}

async function listSourceFiles(): Promise<string[]> {
  const files: string[] = [];
  const glob = new Bun.Glob('src/**/*');

  for await (const file of glob.scan({ cwd: repoRoot, onlyFiles: true })) {
    const fullPath = normalize(join(repoRoot, file));
    if (isIgnoredPath(fullPath)) {
      continue;
    }
    if (!SCAN_EXTENSIONS.has(extname(file))) {
      continue;
    }
    if (!existsSync(fullPath)) {
      continue;
    }
    files.push(fullPath);
  }

  return files.sort();
}

function loadPermissionDefinitions(): PermissionDefinition[] {
  const content = readFileSync(permissionsFile, 'utf8');
  const definitions: PermissionDefinition[] = [];

  for (const key of Object.keys(PERMISSIONS)) {
    const value = PERMISSIONS[key as keyof typeof PERMISSIONS];
    const line = findDefinitionLine(content, key);
    definitions.push({ key, value, line });
  }

  return definitions.sort((left, right) => left.key.localeCompare(right.key));
}

function findDefinitionLine(content: string, key: string): number {
  const pattern = new RegExp(`^\\s*${key}\\s*:`, 'm');
  const match = pattern.exec(content);
  if (match) {
    return content.slice(0, match.index).split('\n').length;
  }

  const spreadMatch = /\.\.\.SHARED_PERMISSIONS/.exec(content);
  if (spreadMatch) {
    return content.slice(0, spreadMatch.index).split('\n').length;
  }

  return 1;
}

function buildValueToKeys(
  definitions: PermissionDefinition[]
): Map<string, string[]> {
  const valueToKeys = new Map<string, string[]>();

  for (const definition of definitions) {
    const keys = valueToKeys.get(definition.value) ?? [];
    keys.push(definition.key);
    valueToKeys.set(definition.value, keys);
  }

  return valueToKeys;
}

function markKeyUsed(usedKeys: Set<string>, key: string): void {
  usedKeys.add(key);
}

function markValueUsed(
  usedKeys: Set<string>,
  value: string,
  valueToKeys: Map<string, string[]>
): void {
  const keys = valueToKeys.get(value);
  if (!keys) {
    return;
  }

  for (const key of keys) {
    usedKeys.add(key);
  }
}

function collectUsagesFromFile(
  filePath: string,
  content: string,
  usedKeys: Set<string>,
  valueToKeys: Map<string, string[]>
): void {
  const isDefinitionFile = filePath === permissionsFile;
  const skipStringLiterals = isDefinitionFile;

  PERMISSION_PROPERTY_REGEX.lastIndex = 0;
  let propertyMatch: RegExpExecArray | null = null;
  while ((propertyMatch = PERMISSION_PROPERTY_REGEX.exec(content))) {
    markKeyUsed(usedKeys, propertyMatch[1]);
  }

  if (skipStringLiterals) {
    return;
  }

  PERMISSION_STRING_REGEX.lastIndex = 0;
  let stringMatch: RegExpExecArray | null = null;
  while ((stringMatch = PERMISSION_STRING_REGEX.exec(content))) {
    markValueUsed(usedKeys, stringMatch[1], valueToKeys);
  }
}

function resolveRoutePermissionMappingFiles(): string[] {
  return ROUTE_PERMISSION_MAPPING_FILES.filter((filePath) =>
    existsSync(filePath)
  ).map((filePath) => formatRelative(filePath));
}

const options = parseCliArgs(process.argv.slice(2));
const definitions = loadPermissionDefinitions();
const valueToKeys = buildValueToKeys(definitions);
const usedKeys = new Set<string>();
const sourceFiles = await listSourceFiles();

for (const filePath of sourceFiles) {
  const content = readFileSync(filePath, 'utf8');
  collectUsagesFromFile(filePath, content, usedKeys, valueToKeys);
}

const unused = definitions
  .filter((definition) => !usedKeys.has(definition.key))
  .map((definition) => ({
    key: definition.key,
    value: definition.value,
    line: definition.line
  }));

const report: UnusedPermissionsReport = {
  permissionsFile: formatRelative(permissionsFile),
  routePermissionMappingFiles: resolveRoutePermissionMappingFiles(),
  permissionCount: definitions.length,
  filesScanned: sourceFiles.length,
  usedCount: definitions.length - unused.length,
  unusedCount: unused.length,
  unused
};

if (options.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Permissions file: ${report.permissionsFile}`);
  if (report.routePermissionMappingFiles.length > 0) {
    console.log(
      `Route permission mappings: ${report.routePermissionMappingFiles.join(', ')}`
    );
  }
  console.log(
    `Scanned ${report.filesScanned} files under src | ${report.permissionCount} permission constants | ${report.usedCount} used | ${report.unusedCount} unused`
  );
  console.log();

  if (unused.length === 0) {
    console.log('No unused permission constants found.');
  } else {
    console.log('Unused permission constants:');
    for (const item of unused) {
      console.log(
        `- ${item.key} (${item.value}) at ${report.permissionsFile}:${item.line}`
      );
    }
    if (!options.verbose) {
      console.log();
      console.log(
        'Run with --verbose for full output or --json for machine-readable output.'
      );
    }
  }
}

process.exit(unused.length > 0 ? 1 : 0);
