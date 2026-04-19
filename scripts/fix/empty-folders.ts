import { existsSync, readdirSync, rmdirSync, statSync } from 'node:fs';
import { join, normalize, relative, resolve } from 'node:path';

const repoRoot = resolve('.');
const scopeRoot = normalize(join(repoRoot, 'src'));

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

function toPosix(filePath: string): string {
  return filePath.replaceAll('\\', '/');
}

function formatRelative(filePath: string): string {
  return toPosix(relative(repoRoot, filePath));
}

function isHiddenName(name: string): boolean {
  return name.startsWith('.');
}

interface FolderContents {
  files: string[];
  subfolders: string[];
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

let prunedCount = 0;
const skippedOnlyIndex: string[] = [];

function pruneEmpty(dir: string): void {
  const contents = readFolder(dir);

  for (const subfolder of contents.subfolders) {
    pruneEmpty(subfolder);
  }

  if (normalize(dir) === scopeRoot) {
    return;
  }

  const updated = readFolder(dir);

  if (updated.files.length === 0 && updated.subfolders.length === 0) {
    try {
      rmdirSync(dir);
      console.log(`Removed empty: ${formatRelative(dir)}`);
      prunedCount++;
    } catch (error) {
      console.error(`Failed to remove ${formatRelative(dir)}:`, error);
    }
    return;
  }

  if (updated.subfolders.length === 0 && updated.files.length === 1) {
    const only = updated.files[0];
    if (only === 'index.ts' || only === 'index.tsx' || only === 'index.js' || only === 'index.jsx') {
      skippedOnlyIndex.push(`${formatRelative(dir)} [${only}]`);
    }
  }
}

if (!existsSync(scopeRoot) || !statSync(scopeRoot).isDirectory()) {
  console.error(`Scope is not a directory: ${formatRelative(scopeRoot)}`);
  process.exit(1);
}

console.log(`Scope: ${formatRelative(scopeRoot)}`);
pruneEmpty(scopeRoot);

console.log();
console.log(`Pruned ${prunedCount} empty folder(s).`);

if (skippedOnlyIndex.length > 0) {
  console.log();
  console.log(
    `Left ${skippedOnlyIndex.length} folder(s) with only an index file for manual review:`
  );
  for (const entry of skippedOnlyIndex) {
    console.log(`- ${entry}`);
  }
  process.exit(1);
}
