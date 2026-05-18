import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';

const root = path.join(import.meta.dir, '..');

function forwardSignalToChildren(
  children: ReturnType<typeof spawn>[],
  signal: NodeJS.Signals
) {
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode !== null) {
      continue;
    }

    child.kill(signal);
  }
}

try {
  const sync = spawn('bun', ['run', 'sync:convex'], {
    cwd: path.join(root, 'naab-fe'),
    stdio: 'inherit',
    env: process.env,
    shell: false,
  });
  const syncExitCode = await new Promise<number | null>((resolve, reject) => {
    sync.once('error', reject);
    sync.once('exit', (code) => resolve(code));
  });

  if (syncExitCode !== 0) {
    process.exit(syncExitCode ?? 1);
  }

  const fe = spawn('bun', ['run', 'dev:vite'], {
    cwd: path.join(root, 'naab-fe'),
    stdio: 'inherit',
    env: process.env,
    shell: false,
  });
  const be = spawn('bun', ['run', 'dev'], {
    cwd: path.join(root, 'naab-be'),
    stdio: 'inherit',
    env: process.env,
    shell: false,
  });

  const children = [fe, be];
  const onSignal = (signal: NodeJS.Signals) => {
    forwardSignalToChildren(children, signal);
  };

  process.once('SIGINT', () => onSignal('SIGINT'));
  process.once('SIGTERM', () => onSignal('SIGTERM'));

  const exitCode = await new Promise<number>((resolve, reject) => {
    let pending = children.length;
    let code = 0;

    const onExit = (childExitCode: number | null) => {
      if (childExitCode !== 0 && childExitCode !== null) {
        code = childExitCode;
      }

      pending -= 1;
      if (pending === 0) {
        resolve(code);
      }
    };

    for (const child of children) {
      child.once('error', reject);
      child.once('exit', onExit);
    }
  });

  process.exit(exitCode);
} catch (error) {
  console.error(error);
  process.exit(1);
}
