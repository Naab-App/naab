import { spawn } from 'node:child_process';
import { waitForChildExit } from './child-process.mjs';

/**
 * @param {string[]} command
 * @param {string} cwd
 * @param {NodeJS.ProcessEnv} [env]
 */
export function runCommand(command, cwd, env = process.env) {
  const child = spawn(command[0], command.slice(1), {
    cwd,
    stdio: 'inherit',
    env,
    shell: false
  });

  return waitForChildExit(child);
}
