import {
  REPO_ROOT,
  createRepoCommand,
  createScriptCommand,
  type Task
} from './helpers';

const TSC_BIN = 'node_modules/typescript/bin/tsc';

export function buildTscTasks(): Task[] {
  return [
    {
      label: 'tsc',
      cmd: createScriptCommand('tsc.ts'),
      group: 'tsc'
    }
  ];
}

async function main(): Promise<void> {
  const proc = Bun.spawn(
    createRepoCommand(TSC_BIN, ['--noEmit', '--pretty']),
    {
      cwd: REPO_ROOT,
      stdout: 'inherit',
      stderr: 'inherit',
      env: { ...process.env, FORCE_COLOR: '1' }
    }
  );

  await proc.exited;
  process.exit(proc.exitCode ?? 1);
}

if (import.meta.main) {
  await main();
}
