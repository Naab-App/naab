/**
 * Renames every `use-*.{ts,tsx}` file inside `src/hooks/` so the file name no
 * longer carries the `use-` prefix (the exported hook identifiers stay the
 * same), and rewrites every import / export reference across the project to
 * point at the new path.
 *
 * Usage (run from the repo root):
 *   bun run scripts/utils/rename-hook-files.ts          # apply changes
 *   bun run scripts/utils/rename-hook-files.ts --dry    # preview only
 */
import { rename } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '../..');
const HOOKS_DIR = join(ROOT, 'src/hooks');
const SRC_DIR = join(ROOT, 'src');
const DRY_RUN = process.argv.includes('--dry');

const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  dim: '\x1b[2m',
  bold: '\x1b[1m'
} as const;

interface RenameRecord {
  oldAbs: string;
  newAbs: string;
  oldAlias: string;
  newAlias: string;
}

function toPosix(p: string): string {
  return p.replace(/\\/g, '/');
}

function stripTsExt(p: string): string {
  return p.replace(/\.(tsx?)$/, '');
}

async function collectRenameTargets(): Promise<RenameRecord[]> {
  const glob = new Bun.Glob('**/use-*.{ts,tsx}');
  const seen = new Set<string>();
  const records: RenameRecord[] = [];

  for await (const rel of glob.scan({ cwd: HOOKS_DIR, onlyFiles: true })) {
    const oldAbs = resolve(HOOKS_DIR, rel);
    const key = oldAbs.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const ext = extname(oldAbs);
    const oldBase = basename(oldAbs, ext);
    const newBase = oldBase.replace(/^use-/, '');
    if (newBase === oldBase) continue;

    const dirAbs = dirname(oldAbs);
    const newAbs = join(dirAbs, newBase + ext);

    const oldAlias = '@/' + stripTsExt(toPosix(relative(SRC_DIR, oldAbs)));
    const newAlias = '@/' + stripTsExt(toPosix(relative(SRC_DIR, newAbs)));

    records.push({ oldAbs, newAbs, oldAlias, newAlias });
  }

  records.sort((a, b) => a.oldAbs.localeCompare(b.oldAbs));

  return records;
}

async function detectCollisions(records: RenameRecord[]): Promise<string[]> {
  const issues: string[] = [];

  const newPaths = new Map<string, string>();
  for (const r of records) {
    const key = r.newAbs.toLowerCase();
    const existing = newPaths.get(key);
    if (existing) {
      issues.push(
        `Two source files would be renamed to the same target:\n    ${existing}\n    ${r.oldAbs}\n  -> ${r.newAbs}`
      );
    } else {
      newPaths.set(key, r.oldAbs);
    }
  }

  for (const r of records) {
    if (r.oldAbs.toLowerCase() === r.newAbs.toLowerCase()) continue;
    if (await Bun.file(r.newAbs).exists()) {
      issues.push(`Target file already exists: ${r.newAbs}`);
    }
  }

  return issues;
}

const SOURCE_GLOBS = [
  'src/**/*.{ts,tsx,js,jsx,mjs,cjs}',
  'scripts/**/*.{ts,tsx,js,jsx,mjs,cjs}'
];

const IGNORED_PATH_SEGMENTS = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.git',
  '.opencode',
  '.next',
  '.cache',
  '.turbo'
]);

const IGNORED_FILE_SUFFIXES = ['routeTree.gen.ts', '.d.ts'];

const IGNORED_PATH_SUBSTRINGS = ['@types/generated'];

function isIgnoredPath(normalizedRel: string): boolean {
  if (IGNORED_PATH_SUBSTRINGS.some((s) => normalizedRel.includes(s))) {
    return true;
  }
  if (IGNORED_FILE_SUFFIXES.some((s) => normalizedRel.endsWith(s))) {
    return true;
  }
  const segments = normalizedRel.split('/');
  return segments.some((segment) => IGNORED_PATH_SEGMENTS.has(segment));
}

async function collectSourceFiles(): Promise<string[]> {
  const seen = new Set<string>();
  const files: string[] = [];

  for (const pattern of SOURCE_GLOBS) {
    const glob = new Bun.Glob(pattern);
    for await (const rel of glob.scan({ cwd: ROOT, onlyFiles: true })) {
      const normalized = toPosix(rel);
      if (isIgnoredPath(normalized)) continue;
      const abs = resolve(ROOT, rel);
      const key = abs.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      files.push(abs);
    }
  }

  return files;
}

const ALIAS_PREFIX = '@/';

const IMPORT_REGEX =
  /(\bfrom\s+|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\2/g;

interface RewriteResult {
  content: string;
  replaced: number;
}

function rewriteFileContent(
  content: string,
  filePath: string,
  aliasMap: Map<string, string>,
  records: RenameRecord[]
): RewriteResult {
  const fileDir = dirname(filePath);
  const relMap = new Map<string, string>();

  for (const r of records) {
    const oldRel = relativeImportSpec(fileDir, r.oldAbs);
    const newRel = relativeImportSpec(fileDir, r.newAbs);
    relMap.set(oldRel, newRel);
  }

  let replaced = 0;
  const next = content.replace(
    IMPORT_REGEX,
    (full, prefix: string, quote: string, spec: string) => {
      const cleaned = stripTsExt(spec);
      let target: string | undefined;

      if (cleaned.startsWith(ALIAS_PREFIX)) {
        target = aliasMap.get(cleaned);
      } else if (cleaned.startsWith('.')) {
        target = relMap.get(cleaned);
      }

      if (!target || target === cleaned) return full;

      replaced += 1;

      return `${prefix}${quote}${target}${quote}`;
    }
  );

  return { content: next, replaced };
}

function relativeImportSpec(fromDir: string, targetAbs: string): string {
  const relPath = stripTsExt(toPosix(relative(fromDir, targetAbs)));

  return relPath.startsWith('.') ? relPath : './' + relPath;
}

function buildAliasMap(records: RenameRecord[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const r of records) {
    map.set(r.oldAlias, r.newAlias);
  }

  return map;
}

function log(msg: string): void {
  console.warn(msg);
}

async function main(): Promise<void> {
  const start = performance.now();

  log(
    `${COLORS.bold}Renaming hook files in ${toPosix(relative(ROOT, HOOKS_DIR))}/${COLORS.reset}${DRY_RUN ? ` ${COLORS.yellow}(dry run)${COLORS.reset}` : ''}`
  );

  const records = await collectRenameTargets();
  if (records.length === 0) {
    log(`${COLORS.yellow}No use-* hook files found, nothing to do.${COLORS.reset}`);
    return;
  }

  log(
    `Found ${COLORS.bold}${records.length}${COLORS.reset} hook file(s) to rename.`
  );

  const collisions = await detectCollisions(records);
  if (collisions.length > 0) {
    log(`\n${COLORS.red}Refusing to continue, collisions detected:${COLORS.reset}`);
    for (const c of collisions) log(`  ${COLORS.red}-${COLORS.reset} ${c}`);
    process.exit(1);
  }

  const sourceFiles = await collectSourceFiles();
  log(
    `Scanning ${COLORS.bold}${sourceFiles.length}${COLORS.reset} source file(s) for import references...`
  );

  const aliasMap = buildAliasMap(records);

  let filesChanged = 0;
  let totalReplaced = 0;

  for (const file of sourceFiles) {
    const original = await Bun.file(file).text();
    const { content, replaced } = rewriteFileContent(
      original,
      file,
      aliasMap,
      records
    );

    if (replaced > 0 && content !== original) {
      filesChanged += 1;
      totalReplaced += replaced;

      if (!DRY_RUN) {
        await Bun.write(file, content);
      }

      log(
        `  ${COLORS.cyan}${toPosix(relative(ROOT, file))}${COLORS.reset} ${COLORS.dim}(${replaced} replacement${replaced === 1 ? '' : 's'})${COLORS.reset}`
      );
    }
  }

  log(
    `\n${COLORS.green}${filesChanged}${COLORS.reset} file(s) ${DRY_RUN ? 'would be' : ''} updated ${COLORS.dim}(${totalReplaced} import replacement${totalReplaced === 1 ? '' : 's'})${COLORS.reset}`
  );

  log(`\n${COLORS.bold}${DRY_RUN ? 'Would rename' : 'Renaming'} files:${COLORS.reset}`);
  for (const r of records) {
    log(
      `  ${COLORS.dim}${toPosix(relative(ROOT, r.oldAbs))}${COLORS.reset} -> ${COLORS.green}${toPosix(relative(ROOT, r.newAbs))}${COLORS.reset}`
    );

    if (!DRY_RUN) {
      await rename(r.oldAbs, r.newAbs);
    }
  }

  const durationMs = Math.round(performance.now() - start);

  log(
    `\n${COLORS.green}${COLORS.bold}Done${COLORS.reset} ${COLORS.dim}(${durationMs}ms)${COLORS.reset}`
  );

  if (DRY_RUN) {
    log(
      `${COLORS.yellow}Dry run only — no files were modified. Re-run without --dry to apply.${COLORS.reset}`
    );
  }
}

await main();
