import { cpus } from 'node:os';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execPath } from 'node:process';

function findNodeModulesDir(startDir = resolve('.')) {
  let dir = startDir;

  while (true) {
    const candidate = join(dir, 'node_modules');
    if (existsSync(candidate)) {
      return candidate;
    }

    const parent = dirname(dir);
    if (parent === dir) {
      return candidate;
    }

    dir = parent;
  }
}

const NODE_MODULES_DIR = findNodeModulesDir();
const ESLINT_BIN = join(NODE_MODULES_DIR, 'eslint/bin/eslint.js');
const PRETTIER_BIN = join(NODE_MODULES_DIR, 'prettier/bin/prettier.cjs');
const ESLINT_CACHE_DIR = join(NODE_MODULES_DIR, '.cache/eslint');

const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  dim: '\x1b[2m',
  bold: '\x1b[1m'
} as const;

interface Task {
  label: string;
  cmd: string[];
  color: string;
  group?: string;
}

interface TaskResult {
  label: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
  group?: string;
}

const IGNORE = [
  'node_modules',
  'routeTree.gen',
  '@types/generated',
  'tsc-trace',
  '.opencode',
  '.github/skills'
];

async function discoverSourceFiles(): Promise<string[]> {
  const glob = new Bun.Glob('src/**/*.{ts,tsx}');
  const files: string[] = [];
  for await (const path of glob.scan({ cwd: '.', onlyFiles: true })) {
    if (!IGNORE.some((p) => path.includes(p))) {
      files.push(path);
    }
  }

  return files;
}

function splitChunks<T>(items: T[], n: number): T[][] {
  const chunks: T[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < items.length; i++) {
    chunks[i % n].push(items[i]);
  }

  return chunks.filter((c) => c.length > 0);
}

async function runTask(task: Task): Promise<TaskResult> {
  const start = performance.now();

  const proc = Bun.spawn(task.cmd, {
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, FORCE_COLOR: '1' }
  });

  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text()
  ]);

  await proc.exited;

  return {
    label: task.label,
    exitCode: proc.exitCode ?? 1,
    stdout,
    stderr,
    durationMs: Math.round(performance.now() - start),
    group: task.group
  };
}

function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
}

function printResult(result: TaskResult, color: string) {
  const icon = result.exitCode === 0 ? `${COLORS.green}✓` : `${COLORS.red}✗`;
  const time = `${COLORS.dim}${formatMs(result.durationMs)}${COLORS.reset}`;
  console.warn(`  ${icon} ${color}${result.label}${COLORS.reset} ${time}`);
}

function printGroupErrors(results: TaskResult[]) {
  const failed = results.filter((r) => r.exitCode !== 0);
  for (const result of failed) {
    const output = (result.stdout + result.stderr).trim();
    if (output) {
      console.warn(output);
    }
  }
  if (failed.length > 0) console.warn();
}

const mode = process.argv[2] ?? 'check';
const isCheck = mode !== 'fix';
const coreCount = cpus().length;
const workerCount = Math.min(Math.max(Math.floor(coreCount / 3), 2), 6);

const allFiles = await discoverSourceFiles();
const eslintFiles = allFiles.filter((f) => !f.endsWith('.d.ts'));

const eslintChunks = splitChunks(eslintFiles, workerCount);
const prettierChunks = splitChunks(allFiles, workerCount);

const eslintTasks: Task[] = eslintChunks.map((chunk, i) => ({
  label: `eslint [${i + 1}/${eslintChunks.length}]`,
  cmd: [
    execPath,
    ESLINT_BIN,
      '--cache',
      '--cache-strategy',
      'content',
      '--cache-location',
      join(ESLINT_CACHE_DIR, `.eslintcache.${i}`),
    '--no-warn-ignored',
    ...(isCheck ? [] : ['--fix']),
    ...chunk
  ],
  color: COLORS.cyan,
  group: 'eslint'
}));

const prettierTasks: Task[] = prettierChunks.map((chunk, i) => ({
  label: `prettier [${i + 1}/${prettierChunks.length}]`,
  cmd: [
    'bun',
    PRETTIER_BIN,
    isCheck ? '--check' : '--write',
    '--ignore-unknown',
    '--no-error-on-unmatched-pattern',
    ...chunk
  ],
  color: COLORS.yellow,
  group: 'prettier'
}));

const tscTask: Task[] = isCheck
  ? [
      {
        label: 'tsc',
        cmd: ['tsc', '--noEmit'],
        color: COLORS.green,
        group: 'tsc'
      }
    ]
  : [];

const structureTask: Task[] = isCheck
  ? [
      {
        label: 'structure',
        cmd: ['bun', 'run', 'scripts/enforce-structure.ts'],
        color: COLORS.cyan,
        group: 'structure'
      }
    ]
  : [];

const i18nTask: Task[] = isCheck
  ? [
      {
        label: 'i18n-parity',
        cmd: ['bun', 'run', 'scripts/enforce-i18n.ts'],
        color: COLORS.yellow,
        group: 'i18n'
      }
    ]
  : [];

const allTasks = [
  ...eslintTasks,
  ...prettierTasks,
  ...tscTask,
  ...structureTask,
  ...i18nTask
];

console.warn(
  `\n${COLORS.bold}Running ${allTasks.length} processes in parallel${COLORS.reset} ${COLORS.dim}(${eslintChunks.length} eslint + ${prettierChunks.length} prettier${isCheck ? ' + 1 tsc + 1 structure + 1 i18n' : ''}, ${coreCount} cores, ${eslintFiles.length} lint / ${allFiles.length} format)${COLORS.reset}\n`
);

const totalStart = performance.now();
const results = await Promise.all(allTasks.map(runTask));
const totalMs = Math.round(performance.now() - totalStart);

const groups = ['eslint', 'prettier', 'tsc', 'structure', 'i18n'] as const;
const groupColors: Record<string, string> = {
  eslint: COLORS.cyan,
  prettier: COLORS.yellow,
  tsc: COLORS.green,
  structure: COLORS.cyan,
  i18n: COLORS.yellow
};

const allFailed: TaskResult[] = [];

for (const group of groups) {
  const groupResults = results.filter((r) => r.group === group);
  if (groupResults.length === 0) continue;

  const groupFailed = groupResults.filter((r) => r.exitCode !== 0);
  const groupPassed = groupResults.length - groupFailed.length;
  const maxDuration = Math.max(...groupResults.map((r) => r.durationMs));
  const icon = groupFailed.length === 0 ? `${COLORS.green}✓` : `${COLORS.red}✗`;
  const color = groupColors[group];

  if (groupResults.length === 1) {
    printResult(groupResults[0], color);
    if (groupFailed.length > 0) printGroupErrors(groupFailed);
  } else {
    console.warn(
      `  ${icon} ${color}${group}${COLORS.reset} ${COLORS.dim}${groupResults.length} workers, wall ${formatMs(maxDuration)} (${groupPassed}/${groupResults.length} passed)${COLORS.reset}`
    );
    if (groupFailed.length > 0) printGroupErrors(groupFailed);
  }

  allFailed.push(...groupFailed);
}

const sequentialMs = results.reduce((sum, r) => sum + r.durationMs, 0);
const savedMs = sequentialMs - totalMs;

console.warn(
  `\n${COLORS.dim}total: ${formatMs(totalMs)} (saved ${formatMs(savedMs)} vs sequential)${COLORS.reset}`
);

if (allFailed.length > 0) {
  const failedGroups = [...new Set(allFailed.map((r) => r.group))];
  console.warn(
    `\n${COLORS.red}${COLORS.bold}Failed:${COLORS.reset} ${failedGroups.join(', ')}`
  );
  process.exit(1);
}

console.warn(`\n${COLORS.green}${COLORS.bold}All checks passed${COLORS.reset}`);
