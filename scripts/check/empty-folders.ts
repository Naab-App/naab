import { existsSync, readdirSync, rmdirSync, statSync } from 'node:fs';
import { join, normalize, relative, resolve } from 'node:path';

const repoRoot = resolve('.');
const scopeRoot = normalize(join(repoRoot, 'src'));

const prune = process.argv.includes('--prune');

const INDEX_FILE_BASENAMES = new Set([
  'index.ts',
  'index.tsx',
  'index.js',
  'index.jsx'
]);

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

type FolderKind = 'empty' | 'only-index';

interface Finding {
  folder: string;
  kind: FolderKind;
  indexFile?: string;
}

interface FolderContents {
  files: string[];
  subfolders: string[];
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
    } else if (entry.isFile()) {
      files.push(entry.name);
    }
  }

  return { files, subfolders };
}

function categorize(contents: FolderContents): FolderKind | null {
  if (contents.files.length === 0 && contents.subfolders.length === 0) {
    return 'empty';
  }

  if (
    contents.subfolders.length === 0 &&
    contents.files.length === 1 &&
    INDEX_FILE_BASENAMES.has(contents.files[0])
  ) {
    return 'only-index';
  }

  return null;
}

const findings: Finding[] = [];

function walk(dir: string): void {
  const contents = readFolder(dir);

  for (const subfolder of contents.subfolders) {
    walk(subfolder);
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
    kind,
    indexFile: kind === 'only-index' ? contents.files[0] : undefined
  });
}

if (!existsSync(scopeRoot) || !statSync(scopeRoot).isDirectory()) {
  console.error(`Scope is not a directory: ${formatRelative(scopeRoot)}`);
  process.exit(1);
}

walk(scopeRoot);

findings.sort((left, right) => left.folder.localeCompare(right.folder));

const emptyFolders = findings.filter((finding) => finding.kind === 'empty');
const onlyIndexFolders = findings.filter(
  (finding) => finding.kind === 'only-index'
);

console.log(`Scope: ${formatRelative(scopeRoot)}`);
console.log(
  `Total flagged folders: ${findings.length} (${emptyFolders.length} empty, ${onlyIndexFolders.length} only-index)`
);
console.log();

if (emptyFolders.length > 0) {
  console.log(`== Empty folders (${emptyFolders.length}) ==`);
  for (const finding of emptyFolders) {
    console.log(`- ${formatRelative(finding.folder)}`);
  }
  console.log();
}

if (onlyIndexFolders.length > 0) {
  console.log(`== Folders with only an index file (${onlyIndexFolders.length}) ==`);
  for (const finding of onlyIndexFolders) {
    console.log(`- ${formatRelative(finding.folder)} [${finding.indexFile}]`);
  }
  console.log();
}

if (findings.length === 0) {
  console.log('No empty or only-index folders found.');
}

if (prune && emptyFolders.length > 0) {
  let removed = 0;
  for (const finding of emptyFolders) {
    try {
      rmdirSync(finding.folder);
      removed++;
    } catch (error) {
      console.error(
        `Failed to remove ${formatRelative(finding.folder)}:`,
        error
      );
    }
  }
  console.log();
  console.log(
    `Pruned ${removed} empty folder(s). (${onlyIndexFolders.length} only-index folder(s) left for manual review.)`
  );
  if (removed === emptyFolders.length && onlyIndexFolders.length === 0) {
    process.exit(0);
  }
}

if (findings.length > 0 && !prune) {
  process.exit(1);
}

if (prune && onlyIndexFolders.length > 0) {
  process.exit(1);
}
