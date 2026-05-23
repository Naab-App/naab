import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import {
  registerChildSignalForwarding,
  waitForAllChildrenExit
} from './lib/child-process.mjs';
import { runCommand } from './lib/run-command.mjs';

const root = path.join(import.meta.dir, '..');

try {
  const syncExitCode = await runCommand(['bun', 'run', 'sync:convex'], path.join(root, 'naab-fe'));

  if (syncExitCode !== 0) {
    process.exit(syncExitCode ?? 1);
  }

  const fe = spawn('bun', ['run', 'dev:vite'], {
    cwd: path.join(root, 'naab-fe'),
    stdio: 'inherit',
    env: process.env,
    shell: false
  });
  const be = spawn('bun', ['run', 'dev'], {
    cwd: path.join(root, 'naab-be'),
    stdio: 'inherit',
    env: process.env,
    shell: false
  });

  const children = [fe, be];
  registerChildSignalForwarding(children);

  const exitCode = await waitForAllChildrenExit(children);
  process.exit(exitCode);
} catch (error) {
  console.error(error);
  process.exit(1);
}
