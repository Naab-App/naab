/**
 * @param {import('node:child_process').ChildProcess[]} children
 * @param {NodeJS.Signals} signal
 */
export function forwardSignalToChildren(children, signal) {
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode !== null) {
      continue;
    }

    child.kill(signal);
  }
}

/**
 * @param {import('node:child_process').ChildProcess[]} children
 */
export function registerChildSignalForwarding(children) {
  const onSignal = (signal) => forwardSignalToChildren(children, signal);
  process.once('SIGINT', () => onSignal('SIGINT'));
  process.once('SIGTERM', () => onSignal('SIGTERM'));
}

/**
 * @param {import('node:child_process').ChildProcess} child
 * @returns {Promise<number | null>}
 */
export function waitForChildExit(child) {
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code) => resolve(code));
  });
}

/**
 * @param {import('node:child_process').ChildProcess[]} children
 * @returns {Promise<number>}
 */
export function waitForAllChildrenExit(children) {
  return new Promise((resolve, reject) => {
    let pending = children.length;
    let code = 0;

    const onExit = (childExitCode) => {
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
}

/**
 * @param {import('node:child_process').ChildProcess} child
 * @param {NodeJS.Signals} [signal]
 * @param {number} [graceMs]
 */
export async function stopChildIfRunning(
  child,
  signal = 'SIGTERM',
  graceMs = 5000
) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return;
  }

  child.kill(signal);

  await Promise.race([
    new Promise((resolve) => child.once('exit', resolve)),
    new Promise((resolve) => setTimeout(resolve, graceMs))
  ]);

  if (child.exitCode === null && child.signalCode === null) {
    child.kill('SIGKILL');
  }
}
