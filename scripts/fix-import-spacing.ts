import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SUPPORTED_EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.mjs',
  '.cjs',
  '.mts',
  '.cts'
]);

const IGNORED_PATHS = [
  /^src\/routeTree\.gen\.ts$/,
  /^src\/@types\/generated\//
];

type ParseResult = { hasIssue: boolean; fixedContent: string };
type InputOptions = {
  changedOnly: boolean;
  fallbackToChanged: boolean;
};

function normalizeToRelative(filePath: string): string {
  const absolutePath = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath);

  return path.relative(process.cwd(), absolutePath).replaceAll('\\', '/');
}

function shouldCheckFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase();
  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    return false;
  }

  return !IGNORED_PATHS.some((pattern) => pattern.test(filePath));
}

function listTrackedFiles(): string[] {
  const stdout = execFileSync(
    'git',
    [
      'ls-files',
      '--',
      '*.js',
      '*.jsx',
      '*.ts',
      '*.tsx',
      '*.mjs',
      '*.cjs',
      '*.mts',
      '*.cts'
    ],
    { encoding: 'utf8' }
  );

  return stdout
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((filePath) => filePath.replaceAll('\\', '/'));
}

function listChangedFiles(): string[] {
  const runGit = (args: string[]): string =>
    execFileSync(
      'git',
      ['-c', 'core.safecrlf=false', ...args],
      { encoding: 'utf8' }
    );

  const unstaged = runGit([
    'diff',
    '--name-only',
    '--diff-filter=ACMRTUXB',
    '--'
  ]);
  const staged = runGit([
    'diff',
    '--name-only',
    '--cached',
    '--diff-filter=ACMRTUXB',
    '--'
  ]);
  const untracked = runGit(['ls-files', '--others', '--exclude-standard']);

  return [unstaged, staged, untracked]
    .join('\n')
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((filePath) => filePath.replaceAll('\\', '/'))
    .filter((filePath, index, all) => all.indexOf(filePath) === index);
}

function ensureBlankLineAfterImports(
  _filePath: string,
  sourceText: string
): ParseResult {
  const lines = sourceText.split(/\r?\n/u);
  const lineEnding = sourceText.includes('\r\n') ? '\r\n' : '\n';
  const hasTrailingLineEnding = /\r?\n$/u.test(sourceText);

  let cursor = 0;
  let insideBlockComment = false;

  const trimBom = (value: string): string =>
    value.startsWith('\uFEFF') ? value.slice(1) : value;
  const isDirectiveLine = (value: string): boolean => {
    const trimmed = value.trim();
    return /^(['"])(?:\\.|(?!\1).)*\1;?$/u.test(trimmed);
  };
  const isShebangLine = (value: string): boolean => value.startsWith('#!');

  while (cursor < lines.length) {
    const trimmed = trimBom(lines[cursor]).trim();
    if (trimmed === '') {
      cursor += 1;
      continue;
    }

    if (insideBlockComment) {
      if (trimmed.includes('*/')) {
        insideBlockComment = false;
      }
      cursor += 1;
      continue;
    }

    if (trimmed.startsWith('//')) {
      cursor += 1;
      continue;
    }

    if (isShebangLine(trimmed)) {
      cursor += 1;
      continue;
    }

    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) {
        insideBlockComment = true;
      }
      cursor += 1;
      continue;
    }

    if (isDirectiveLine(trimmed)) {
      cursor += 1;
      continue;
    }

    break;
  }

  if (
    cursor >= lines.length ||
    !trimBom(lines[cursor]).trim().startsWith('import')
  ) {
    return { hasIssue: false, fixedContent: sourceText };
  }

  let lastImportLine = -1;

  while (cursor < lines.length) {
    const trimmed = trimBom(lines[cursor]).trim();
    if (!trimmed.startsWith('import')) {
      break;
    }

    while (cursor < lines.length) {
      const line = lines[cursor];
      const isImportComplete = line.includes(';');
      if (isImportComplete) {
        lastImportLine = cursor;
        cursor += 1;
        break;
      }

      cursor += 1;
      if (cursor >= lines.length) {
        lastImportLine = lines.length - 1;
      }
    }

    while (cursor < lines.length && lines[cursor].trim() === '') {
      cursor += 1;
    }
  }

  if (lastImportLine < 0) {
    return { hasIssue: false, fixedContent: sourceText };
  }

  let firstNonEmptyLineAfterImports = lastImportLine + 1;
  while (
    firstNonEmptyLineAfterImports < lines.length &&
    lines[firstNonEmptyLineAfterImports].trim() === ''
  ) {
    firstNonEmptyLineAfterImports += 1;
  }

  if (firstNonEmptyLineAfterImports >= lines.length) {
    return { hasIssue: false, fixedContent: sourceText };
  }

  const hasBlankLine = firstNonEmptyLineAfterImports > lastImportLine + 1;
  if (hasBlankLine) {
    return { hasIssue: false, fixedContent: sourceText };
  }

  lines.splice(firstNonEmptyLineAfterImports, 0, '');
  let fixedContent = lines.join(lineEnding);
  if (hasTrailingLineEnding && !fixedContent.endsWith(lineEnding)) {
    fixedContent += lineEnding;
  }

  return { hasIssue: true, fixedContent };
}

function getInputFiles(args: string[], options: InputOptions): string[] {
  if (options.changedOnly) {
    return listChangedFiles();
  }

  if (args.length === 0) {
    return listTrackedFiles();
  }

  const fromArgs = args
    .map((filePath) => normalizeToRelative(filePath))
    .filter((filePath) => existsSync(filePath));

  if (fromArgs.length > 0) {
    return fromArgs;
  }

  if (options.fallbackToChanged) {
    return listChangedFiles();
  }

  return [];
}

function main(): void {
  const write = process.argv.includes('--write');
  const changedOnly = process.argv.includes('--changed');
  const fallbackToChanged = process.argv.includes('--fallback-changed');
  const fileArgs = process.argv
    .slice(2)
    .filter(
      (arg) =>
        arg !== '--write' &&
        arg !== '--changed' &&
        arg !== '--fallback-changed' &&
        !arg.startsWith('--')
    );

  const inputFiles = getInputFiles(fileArgs, {
    changedOnly,
    fallbackToChanged
  }).filter(shouldCheckFile);

  const filesWithIssues: string[] = [];
  let fixedCount = 0;

  for (const filePath of inputFiles) {
    const sourceText = readFileSync(filePath, 'utf8');
    const { hasIssue, fixedContent } = ensureBlankLineAfterImports(
      filePath,
      sourceText
    );

    if (!hasIssue) {
      continue;
    }

    filesWithIssues.push(filePath);

    if (write) {
      writeFileSync(filePath, fixedContent, 'utf8');
      fixedCount += 1;
    }
  }

  if (filesWithIssues.length === 0) {
    console.log('Import spacing check passed.');
    return;
  }

  if (write) {
    console.log(`Fixed import spacing in ${fixedCount} file(s).`);
    return;
  }

  console.error(
    'Missing blank line after top import block in the following files:'
  );
  for (const filePath of filesWithIssues) {
    console.error(`- ${filePath}`);
  }
  process.exitCode = 1;
}

main();
