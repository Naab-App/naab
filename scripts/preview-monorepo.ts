import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';

const root = path.join(import.meta.dir, '..');
const feDir = path.join(root, 'naab-fe');
const beDir = path.join(root, 'naab-be');

const DEFAULT_FE_PREVIEW_PORT = 4300;
const DEFAULT_BE_DEV_PORT = 3210;

function loadEnvFile(filePath: string): Record<string, string> {
  if (!existsSync(filePath)) {
    return {};
  }

  const env: Record<string, string> = {};

  for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) {
      continue;
    }

    const [, key, rawValue] = match;
    const value = rawValue.trim();
    const quote = value[0];
    env[key] =
      (quote === '"' || quote === "'") && value.endsWith(quote)
        ? value.slice(1, -1)
        : rawValue;
  }

  return env;
}

function getFePreviewPort(): number {
  const env = {
    ...loadEnvFile(path.join(feDir, '.env')),
    ...loadEnvFile(path.join(feDir, '.env.local')),
  };

  const port = Number(env.VITE_PREVIEW_PORT || DEFAULT_FE_PREVIEW_PORT);
  return Number.isFinite(port) ? port : DEFAULT_FE_PREVIEW_PORT;
}

function getBeDevUrl(): string {
  const env = {
    ...loadEnvFile(path.join(beDir, '.env')),
    ...loadEnvFile(path.join(beDir, '.env.local')),
  };

  return (
    env.CONVEX_SELF_HOSTED_URL ||
    env.CONVEX_CLOUD_ORIGIN ||
    `http://127.0.0.1:${DEFAULT_BE_DEV_PORT}`
  );
}

async function isBackendHealthy(baseUrl: string): Promise<boolean> {
  const versionUrl = `${baseUrl.replace(/\/$/, '')}/version`;

  try {
    const response = await fetch(versionUrl, {
      signal: AbortSignal.timeout(2500),
    });
    return response.ok;
  } catch {
    return false;
  }
}

function getListeningPids(port: number): number[] {
  if (process.platform === 'win32') {
    const result = spawnSync('netstat', ['-ano', '-p', 'tcp'], {
      encoding: 'utf8',
      shell: false,
    });

    if (result.status !== 0) {
      return [];
    }

    const pids = new Set<number>();
    const portToken = `:${port}`;

    for (const line of result.stdout.split(/\r?\n/)) {
      if (!line.includes('LISTENING') || !line.includes(portToken)) {
        continue;
      }

      const parts = line.trim().split(/\s+/);
      const pid = Number(parts.at(-1));
      if (Number.isInteger(pid) && pid > 0) {
        pids.add(pid);
      }
    }

    return [...pids];
  }

  const result = spawnSync('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN'], {
    encoding: 'utf8',
    shell: false,
  });

  if (result.status !== 0) {
    return [];
  }

  return result.stdout
    .split(/\r?\n/)
    .map((value) => Number(value.trim()))
    .filter((pid) => Number.isInteger(pid) && pid > 0);
}

function isPortInUse(port: number): boolean {
  return getListeningPids(port).length > 0;
}

function killPort(port: number): void {
  const pids = getListeningPids(port);
  if (pids.length === 0) {
    return;
  }

  console.log(`[preview] Closing port ${port} (PID${pids.length === 1 ? '' : 's'}: ${pids.join(', ')})...`);

  for (const pid of pids) {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(pid), '/F'], { shell: false });
      continue;
    }

    spawnSync('kill', ['-9', String(pid)], { shell: false });
  }
}

function runCommand(command: string[], cwd: string): Promise<number | null> {
  const child = spawn(command[0], command.slice(1), {
    cwd,
    stdio: 'inherit',
    env: process.env,
    shell: false,
  });

  return new Promise<number | null>((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code) => resolve(code));
  });
}

function forwardSignalToChildren(
  children: ChildProcess[],
  signal: NodeJS.Signals
) {
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode !== null) {
      continue;
    }

    child.kill(signal);
  }
}

async function waitForBackendReady(
  baseUrl: string,
  timeoutMs = 120_000
): Promise<boolean> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (await isBackendHealthy(baseUrl)) {
      return true;
    }

    await Bun.sleep(500);
  }

  return false;
}

try {
  const fePreviewPort = getFePreviewPort();
  killPort(fePreviewPort);

  console.log('[preview] Building frontend (preview mode)...');
  const buildExitCode = await runCommand(
    ['bun', 'run', 'build:preview'],
    feDir
  );

  if (buildExitCode !== 0) {
    process.exit(buildExitCode ?? 1);
  }

  const beDevUrl = getBeDevUrl();
  const beAlreadyRunning = await isBackendHealthy(beDevUrl);
  const managedChildren: ChildProcess[] = [];
  let startedBe = false;

  if (beAlreadyRunning) {
    console.log(`[preview] Backend already ready at ${beDevUrl}`);
  } else {
    console.log(
      `[preview] Backend not ready at ${beDevUrl}, starting dev (Docker + Convex CLI)...`
    );

    const be = spawn('bun', ['run', 'dev'], {
      cwd: beDir,
      stdio: 'inherit',
      env: process.env,
      shell: false,
    });
    managedChildren.push(be);
    startedBe = true;

    const beReady = await waitForBackendReady(beDevUrl);
    if (!beReady) {
      console.error(
        `[preview] Timed out waiting for backend at ${beDevUrl}/version`
      );
      forwardSignalToChildren(managedChildren, 'SIGTERM');
      process.exit(1);
    }
  }

  const fe = spawn('bun', ['run', 'preview'], {
    cwd: feDir,
    stdio: 'inherit',
    env: process.env,
    shell: false,
  });
  managedChildren.push(fe);

  const onSignal = (signal: NodeJS.Signals) => {
    forwardSignalToChildren(managedChildren, signal);
  };

  process.once('SIGINT', () => onSignal('SIGINT'));
  process.once('SIGTERM', () => onSignal('SIGTERM'));

  const exitCode = await new Promise<number>((resolve, reject) => {
    let pending = managedChildren.length;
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

    for (const child of managedChildren) {
      child.once('error', reject);
      child.once('exit', onExit);
    }
  });

  if (startedBe) {
    console.log('[preview] Stopping backend dev started for preview...');
  }

  process.exit(exitCode);
} catch (error) {
  console.error(error);
  process.exit(1);
}
