import path from 'node:path';
import process from 'node:process';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { loadEnvFiles } from './lib/env.mjs';
import {
  DEFAULT_BACKEND_PORT,
  getBackendUrl,
  isBackendHealthy,
  waitForBackendHealthy
} from './lib/backend-health.mjs';
import {
  registerChildSignalForwarding,
  stopChildIfRunning,
  waitForChildExit
} from './lib/child-process.mjs';
import { runCommand } from './lib/run-command.mjs';

const root = path.join(import.meta.dir, '..');
const feDir = path.join(root, 'naab-fe');
const beDir = path.join(root, 'naab-be');

const DEFAULT_FE_PREVIEW_PORT_LOCAL = 4300;

function getFePreviewPort(): number {
  const env = loadEnvFiles(
    path.join(feDir, '.env'),
    path.join(feDir, '.env.local')
  );
  const port = Number(env.VITE_PREVIEW_PORT || DEFAULT_FE_PREVIEW_PORT_LOCAL);

  return Number.isFinite(port) ? port : DEFAULT_FE_PREVIEW_PORT_LOCAL;
}

function getBeDevUrl(): string {
  const env = loadEnvFiles(
    path.join(beDir, '.env'),
    path.join(beDir, '.env.local')
  );

  return getBackendUrl(env, DEFAULT_BACKEND_PORT);
}

function getListeningPids(port: number): number[] {
  if (process.platform === 'win32') {
    const result = spawnSync('netstat', ['-ano', '-p', 'tcp'], {
      encoding: 'utf8',
      shell: false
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
    shell: false
  });

  if (result.status !== 0) {
    return [];
  }

  return result.stdout
    .split(/\r?\n/)
    .map((value) => Number(value.trim()))
    .filter((pid) => Number.isInteger(pid) && pid > 0);
}

function killPort(port: number): void {
  const pids = getListeningPids(port);
  if (pids.length === 0) {
    return;
  }

  console.log(
    `[preview] Closing port ${port} (PID${pids.length === 1 ? '' : 's'}: ${pids.join(', ')})...`
  );

  for (const pid of pids) {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(pid), '/F'], { shell: false });
      continue;
    }

    spawnSync('kill', ['-9', String(pid)], { shell: false });
  }
}

try {
  const fePreviewPort = getFePreviewPort();
  killPort(fePreviewPort);

  console.log('[preview] Building frontend (preview mode)...');
  const buildExitCode = await runCommand(['bun', 'run', 'build:preview'], feDir);

  if (buildExitCode !== 0) {
    process.exit(buildExitCode ?? 1);
  }

  const beDevUrl = getBeDevUrl();
  const beAlreadyRunning = await isBackendHealthy(beDevUrl);
  let beChild: ChildProcess | null = null;
  let startedBe = false;
  let exitCode = 0;

  try {
    if (beAlreadyRunning) {
      console.log(`[preview] Backend already ready at ${beDevUrl}`);
    } else {
      console.log(
        `[preview] Backend not ready at ${beDevUrl}, starting dev (Docker + Convex CLI)...`
      );

      beChild = spawn('bun', ['run', 'dev'], {
        cwd: beDir,
        stdio: 'inherit',
        env: process.env,
        shell: false
      });
      startedBe = true;

      const beReady = await waitForBackendHealthy(beDevUrl);
      if (!beReady) {
        console.error(
          `[preview] Timed out waiting for backend at ${beDevUrl}/version`
        );
        await stopChildIfRunning(beChild);
        process.exit(1);
      }
    }

    const fe = spawn('bun', ['run', 'preview'], {
      cwd: feDir,
      stdio: 'inherit',
      env: process.env,
      shell: false
    });

    const supervisedChildren = beChild ? [fe, beChild] : [fe];
    registerChildSignalForwarding(supervisedChildren);

    exitCode = (await waitForChildExit(fe)) ?? 0;
  } finally {
    if (startedBe && beChild) {
      await stopChildIfRunning(beChild);
      console.log('[preview] Stopped backend dev started for preview.');
    }
  }

  process.exit(exitCode);
} catch (error) {
  console.error(error);
  process.exit(1);
}
