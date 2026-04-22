import {
  REPO_ROOT,
  createRepoCommand,
  createScriptCommand,
  type Task
} from './helpers';

const ESLINT_BIN = 'node_modules/eslint/bin/eslint.js';

interface CliOptions {
  cacheSlot: string;
  files: string[];
}

export function buildEslintTasks(chunks: string[][]): Task[] {
  return chunks.map((chunk, index) => ({
    label: `eslint [${index + 1}/${chunks.length}]`,
    cmd: createScriptCommand('eslint.ts', [
      `--cache-slot=${index}`,
      ...chunk
    ]),
    group: 'eslint'
  }));
}

function parseCliArgs(argv: string[]): CliOptions {
  let cacheSlot = '0';
  const files: string[] = [];

  for (const arg of argv) {
    if (arg.startsWith('--cache-slot=')) {
      cacheSlot = arg.slice('--cache-slot='.length);
      continue;
    }

    files.push(arg);
  }

  return { cacheSlot, files };
}

async function main(): Promise<void> {
  const options = parseCliArgs(process.argv.slice(2));

  if (options.files.length === 0) {
    process.exit(0);
  }

  const proc = Bun.spawn(
    createRepoCommand(ESLINT_BIN, [
      '--cache',
      '--cache-strategy',
      'content',
      '--cache-location',
      `node_modules/.cache/eslint/.eslintcache.${options.cacheSlot}`,
      '--no-warn-ignored',
      ...options.files
    ]),
    {
      cwd: REPO_ROOT,
      stdout: 'pipe',
      stderr: 'pipe',
      env: { ...process.env, FORCE_COLOR: '1' }
    }
  );

  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text()
  ]);
  await proc.exited;

  const output = [stdout, stderr]
    .join('')
    .split(/\r?\n/)
    .filter((line) => !line.includes('`--fix`'))
    .join('\n')
    .trim();

  if (output) {
    console.log(output);
  }

  process.exit(proc.exitCode ?? 1);
}

if (import.meta.main) {
  await main();
}
