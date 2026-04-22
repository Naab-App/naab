import {
  REPO_ROOT,
  createRepoCommand,
  createScriptCommand,
  type Task
} from './helpers';

const PRETTIER_BIN = 'node_modules/prettier/bin/prettier.cjs';

export function buildPrettierTasks(chunks: string[][]): Task[] {
  return chunks.map((chunk, index) => ({
    label: `prettier [${index + 1}/${chunks.length}]`,
    cmd: createScriptCommand('prettier.ts', chunk),
    group: 'prettier'
  }));
}

async function main(): Promise<void> {
  const files = process.argv.slice(2);

  if (files.length === 0) {
    process.exit(0);
  }

  const proc = Bun.spawn(
    createRepoCommand(PRETTIER_BIN, [
      '--check',
      '--ignore-unknown',
      '--no-error-on-unmatched-pattern',
      ...files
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
    .filter((line) => !line.includes('--write'))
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
