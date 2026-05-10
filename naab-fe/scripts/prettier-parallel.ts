import { cpus } from 'node:os';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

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

const PRETTIER_BIN = join(
  findNodeModulesDir(),
  'prettier/bin/prettier.cjs'
);

const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  dim: '\x1b[2m',
  bold: '\x1b[1m'
} as const;

interface TaskResult {
  label: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
}

const IGNORE = [
  'node_modules',
  'dist',
  '.git',
  'bun.lock',
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  '.opencode',
  'routeTree.gen',
  '@types/generated',
  'tsc-trace',
  '.github/skills'
];

async function discoverFiles(): Promise<string[]> {
  const glob = new Bun.Glob(
    '**/*.{ts,tsx,js,jsx,mjs,cjs,json,css,html,md,mdx,yaml,yml}'
  );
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

async function runWorker(label: string, cmd: string[]): Promise<TaskResult> {
  const start = performance.now();

  const proc = Bun.spawn(cmd, {
    stdout: 'pipe',
    stderr: 'pipe',
    env: process.env
  });

  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text()
  ]);

  await proc.exited;

  return {
    label,
    exitCode: proc.exitCode ?? 1,
    stdout,
    stderr,
    durationMs: Math.round(performance.now() - start)
  };
}

function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
}

const mode = process.argv[2] ?? 'check';
const isWrite = mode === 'write';
const coreCount = cpus().length;
const workerCount = Math.min(Math.max(Math.floor(coreCount / 3), 2), 6);

const allFiles = await discoverFiles();
const chunks = splitChunks(allFiles, workerCount);

const modeFlag = isWrite ? '--write' : '--check';

console.warn(
  `\n${COLORS.bold}Prettier ${isWrite ? 'write' : 'check'}${COLORS.reset} ${COLORS.dim}(${chunks.length} workers, ${allFiles.length} files, ${coreCount} cores)${COLORS.reset}\n`
);

const totalStart = performance.now();

const results = await Promise.all(
  chunks.map((chunk, i) =>
    runWorker(`prettier [${i + 1}/${chunks.length}]`, [
      'bun',
      PRETTIER_BIN,
      modeFlag,
      '--ignore-unknown',
      '--no-error-on-unmatched-pattern',
      ...chunk
    ])
  )
);

const totalMs = Math.round(performance.now() - totalStart);
const failed = results.filter((r) => r.exitCode !== 0);

for (const result of results) {
  const icon = result.exitCode === 0 ? `${COLORS.green}✓` : `${COLORS.red}✗`;
  const time = `${COLORS.dim}${formatMs(result.durationMs)}${COLORS.reset}`;
  console.warn(
    `  ${icon} ${COLORS.yellow}${result.label}${COLORS.reset} ${time}`
  );
}

if (failed.length > 0) {
  console.warn();
  for (const result of failed) {
    const output = (result.stdout + result.stderr).trim();
    if (output) console.warn(output);
  }
}

const sequentialMs = results.reduce((sum, r) => sum + r.durationMs, 0);
const savedMs = sequentialMs - totalMs;

console.warn(
  `\n${COLORS.dim}total: ${formatMs(totalMs)} wall (saved ${formatMs(savedMs)} vs sequential)${COLORS.reset}`
);

if (failed.length > 0) {
  console.warn(
    `\n${COLORS.red}${COLORS.bold}${failed.length}/${results.length} workers failed${COLORS.reset}`
  );
  process.exit(1);
}

console.warn(
  `\n${COLORS.green}${COLORS.bold}All files ${isWrite ? 'formatted' : 'passed'}${COLORS.reset}`
);
