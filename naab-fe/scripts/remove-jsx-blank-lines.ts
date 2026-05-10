import { readFile, readdir, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.opencode',
  'coverage',
  'src/@types/generated',
  'tsc-trace'
]);

function isJsxLikePath(path: string): boolean {
  return path.endsWith('.tsx') || path.endsWith('.jsx');
}

function lineEndsWithJsxBoundary(line: string): boolean {
  const t = line.trimEnd();

  return t.endsWith('/>') || (t.endsWith('>') && t.includes('<'));
}

function lineStartsWithJsxOpen(line: string): boolean {
  const t = line.trimStart();

  return t.startsWith('<') && /^<\w|^<\/\w/.test(t);
}

function removeBlankLinesBetweenJsxSiblings(content: string): string {
  const lines = content.split('\n');
  const result: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    result.push(line);

    if (lineEndsWithJsxBoundary(line)) {
      let j = i + 1;
      const blanks: string[] = [];

      while (j < lines.length) {
        const next = lines[j];
        if (next.trim() === '') {
          blanks.push(next);
          j++;
        } else {
          break;
        }
      }

      if (
        blanks.length > 0 &&
        j < lines.length &&
        lineStartsWithJsxOpen(lines[j])
      ) {
        i = j - 1;
      } else {
        for (const blank of blanks) {
          result.push(blank);
        }
        i = j - 1;
      }
    }
    i++;
  }

  return result.join('\n');
}

async function* walk(dir: string, base = ''): AsyncGenerator<string> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const rel = join(base, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name) || SKIP_DIRS.has(rel)) continue;
      yield* walk(join(dir, e.name), rel);
    } else if (e.isFile() && isJsxLikePath(e.name)) {
      yield join(dir, e.name);
    }
  }
}

async function* getFilesToProcess(): AsyncGenerator<string> {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  if (args.length > 0) {
    for (const arg of args) {
      const resolved = isAbsolute(arg) ? arg : join(process.cwd(), arg);
      if (isJsxLikePath(arg)) yield resolved;
    }
  } else {
    yield* walk(ROOT);
  }
}

async function main() {
  let changed = 0;
  for await (const filePath of getFilesToProcess()) {
    const content = await readFile(filePath, 'utf-8');
    const transformed = removeBlankLinesBetweenJsxSiblings(content);
    if (content !== transformed) {
      await writeFile(filePath, transformed);
      changed++;
      process.stdout.write(`${relative(ROOT, filePath)}\n`);
    }
  }
  if (changed > 0) {
    process.stdout.write(`Removed blank lines in ${changed} file(s)\n`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
