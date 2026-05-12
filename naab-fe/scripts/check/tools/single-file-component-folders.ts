import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, normalize, relative, resolve } from 'node:path';
import { COLORS } from '../constants';

const repoRoot = resolve('.');
const scopeRoot = normalize(join(repoRoot, 'src/components'));
const INDEX_FILE = 'index.ts';
const MAX_ROWS_PER_SECTION = 50;
const reportOnly = process.argv.includes('--report-only');

const IGNORED_FOLDER_NAMES = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.git',
  '.cache',
  '.next',
  '.turbo',
  '.vite'
]);

type FolderKind = 'single-file' | 'index-wrapper';

interface FolderContents {
  files: string[];
  subfolders: string[];
}

interface Finding {
  folder: string;
  files: string[];
  kind: FolderKind;
}

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function isHiddenName(name: string): boolean {
  return name.startsWith('.');
}

function readFolder(dir: string): FolderContents {
  let entries: ReturnType<typeof readdirSync>;

  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return { files: [], subfolders: [] };
  }

  const files: string[] = [];
  const subfolders: string[] = [];

  for (const entry of entries) {
    if (isHiddenName(entry.name)) {
      continue;
    }

    if (entry.isDirectory()) {
      if (IGNORED_FOLDER_NAMES.has(entry.name)) {
        continue;
      }

      subfolders.push(join(dir, entry.name));
      continue;
    }

    if (entry.isFile()) {
      files.push(entry.name);
    }
  }

  return {
    files: files.sort((left, right) => left.localeCompare(right)),
    subfolders: subfolders.sort((left, right) => left.localeCompare(right))
  };
}

function categorize(contents: FolderContents): FolderKind | null {
  if (contents.subfolders.length > 0) {
    return null;
  }

  if (contents.files.length === 1) {
    return 'single-file';
  }

  if (contents.files.length === 2 && contents.files.includes(INDEX_FILE)) {
    return 'index-wrapper';
  }

  return null;
}

function walk(dir: string, findings: Finding[]): void {
  const contents = readFolder(dir);

  for (const subfolder of contents.subfolders) {
    walk(subfolder, findings);
  }

  if (normalize(dir) === scopeRoot) {
    return;
  }

  const kind = categorize(contents);
  if (!kind) {
    return;
  }

  findings.push({
    folder: dir,
    files: contents.files,
    kind
  });
}

function printFindings(title: string, findings: Finding[]): void {
  if (findings.length === 0) {
    return;
  }

  console.warn(`${title} (${findings.length}):`);

  for (const finding of findings.slice(0, MAX_ROWS_PER_SECTION)) {
    console.warn(
      `- ${formatRelative(finding.folder)} [${finding.files.join(', ')}]`
    );
  }

  if (findings.length > MAX_ROWS_PER_SECTION) {
    console.warn(`- ... and ${findings.length - MAX_ROWS_PER_SECTION} more`);
  }

  console.warn();
}

if (!existsSync(scopeRoot) || !statSync(scopeRoot).isDirectory()) {
  console.error(`Scope is not a directory: ${formatRelative(scopeRoot)}`);
  process.exit(1);
}

console.warn(
  `\n${COLORS.bold}Running single-file component folder checks...${COLORS.reset}\n`
);

const start = performance.now();
const findings: Finding[] = [];

walk(scopeRoot, findings);
findings.sort((left, right) => left.folder.localeCompare(right.folder));

const singleFileFolders = findings.filter(
  (finding) => finding.kind === 'single-file'
);
const indexWrapperFolders = findings.filter(
  (finding) => finding.kind === 'index-wrapper'
);
const duration = Math.round(performance.now() - start);

console.warn(`Scope: ${formatRelative(scopeRoot)}`);
console.warn(
  `Flagged folders: ${findings.length} (${singleFileFolders.length} single-file, ${indexWrapperFolders.length} index-wrapper) ${COLORS.dim}${duration}ms${COLORS.reset}`
);
console.warn();

if (findings.length === 0) {
  console.warn('No single-file component folders found.');
  process.exit(0);
}

printFindings('Single-file folders', singleFileFolders);
printFindings('Folders with only index.ts plus one file', indexWrapperFolders);

console.warn(
  'These folders add no structure: move the lone implementation file to the parent folder and update imports.'
);

if (reportOnly) {
  console.warn();
  console.warn(
    'Report-only mode: single-file component folders do not fail the aggregate check.'
  );
}

process.exit(reportOnly ? 0 : 1);
