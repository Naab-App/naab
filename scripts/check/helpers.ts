import { dirname, relative, resolve } from 'node:path';
import * as ts from 'typescript';

const CHECK_DIR = import.meta.dir;
const RUNTIME_PATH = process.execPath;

export const REPO_ROOT = resolve(CHECK_DIR, '..', '..');

export interface Task {
  label: string;
  cmd: string[];
  group: string;
}

export interface TaskResult {
  label: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
  group: string;
}

export function createScriptCommand(
  scriptFile: string,
  args: readonly string[] = []
): string[] {
  return [RUNTIME_PATH, resolve(CHECK_DIR, scriptFile), ...args];
}

export function createRepoCommand(
  entryPath: string,
  args: readonly string[] = []
): string[] {
  return [RUNTIME_PATH, resolve(REPO_ROOT, entryPath), ...args];
}

export function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

export function formatRelative(filePath: string): string {
  return toPosix(relative(REPO_ROOT, filePath));
}

export function hasIgnoredSegment(
  filePath: string,
  ignoredSegments: readonly string[]
): boolean {
  const normalized = `/${toPosix(filePath)}/`;
  return ignoredSegments.some((segment) => normalized.includes(segment));
}

export function createWorkspaceProgram(repoRoot = REPO_ROOT): ts.Program {
  const configPath = ts.findConfigFile(
    repoRoot,
    ts.sys.fileExists,
    'tsconfig.json'
  );

  if (!configPath) {
    throw new Error('tsconfig.json not found.');
  }

  const configFile = ts.readConfigFile(configPath, ts.sys.readFile);
  if (configFile.error) {
    throw new Error(
      `Failed to read tsconfig.json: ${ts.flattenDiagnosticMessageText(
        configFile.error.messageText,
        '\n'
      )}`
    );
  }

  const parsed = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    dirname(configPath)
  );

  return ts.createProgram({
    rootNames: parsed.fileNames,
    options: parsed.options
  });
}

export function isWorkspaceFile(fileName: string, repoRoot = REPO_ROOT): boolean {
  const posixFileName = toPosix(resolve(fileName));
  const posixRepoRoot = toPosix(repoRoot);

  return (
    posixFileName.startsWith(posixRepoRoot) &&
    !posixFileName.includes('/node_modules/')
  );
}

export function isWorkspaceTypeScriptSourceFile(
  sourceFile: ts.SourceFile,
  repoRoot = REPO_ROOT
): boolean {
  return !sourceFile.isDeclarationFile && isWorkspaceFile(sourceFile.fileName, repoRoot);
}

export function groupCounts(values: Iterable<string>): Map<string, number> {
  const counts = new Map<string, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return counts;
}

export function sortCountEntries(
  entries: Iterable<[string, number]>
): [string, number][] {
  return [...entries].sort(
    ([leftLabel, leftCount], [rightLabel, rightCount]) =>
      rightCount - leftCount || leftLabel.localeCompare(rightLabel)
  );
}

export function formatCountBreakdown(
  entries: Iterable<[string, number]>,
  maxItems = 3
): string {
  const sorted = sortCountEntries(entries);
  const visible = sorted.slice(0, maxItems);
  const hidden = sorted.slice(maxItems);

  const parts = visible.map(([label, count]) => `${count} ${label}`);
  if (hidden.length > 0) {
    const hiddenCount = hidden.reduce((sum, [, count]) => sum + count, 0);
    parts.push(`${hiddenCount} more`);
  }

  return parts.join(', ');
}

export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`
): string {
  return count === 1 ? singular : plural;
}
