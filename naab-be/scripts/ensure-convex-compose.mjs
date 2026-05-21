import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseEnvFile } from './lib/parse-env-file.mjs';
import { projectRootFrom } from './lib/script-utils.mjs';

const projectRoot = projectRootFrom(import.meta.url);
const DEFAULT_BACKEND_PORT = 3210;
const HEALTH_TIMEOUT_MS = 120_000;
const HEALTH_POLL_MS = 500;

function loadProjectEnv() {
  const env = { ...process.env };

  for (const fileName of ['.env', '.env.local']) {
    const filePath = path.join(projectRoot, fileName);
    if (!existsSync(filePath)) {
      continue;
    }

    for (const [key, value] of parseEnvFile(readFileSync(filePath, 'utf8'))) {
      env[key] ??= value;
    }
  }

  return env;
}

function getBackendUrl(env) {
  return (
    env.CONVEX_SELF_HOSTED_URL ||
    env.CONVEX_CLOUD_ORIGIN ||
    `http://127.0.0.1:${DEFAULT_BACKEND_PORT}`
  );
}

function isLocalHostname(hostname) {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname === '::1'
  );
}

function isLocalBackendUrl(url) {
  try {
    return isLocalHostname(new URL(url).hostname);
  } catch {
    return true;
  }
}

async function isBackendHealthy(baseUrl) {
  const versionUrl = `${baseUrl.replace(/\/$/, '')}/version`;

  try {
    const response = await fetch(versionUrl, {
      signal: AbortSignal.timeout(2500)
    });
    return response.ok;
  } catch {
    return false;
  }
}

function getDockerInfoResult() {
  return spawnSync('docker', ['info'], {
    cwd: projectRoot,
    stdio: 'pipe',
    shell: process.platform === 'win32',
    encoding: 'utf8'
  });
}

function getDockerFailureMessage(result) {
  const stderr = result.stderr?.trim() ?? '';
  const stdout = result.stdout?.trim() ?? '';

  if (result.error) {
    return result.error.message;
  }

  if (stderr) {
    return stderr;
  }

  if (!stdout.includes('Server:')) {
    return 'Docker CLI is installed, but the Docker engine is not reachable.';
  }

  return 'docker info failed';
}

function getWindowsDockerRecoveryHint() {
  return (
    'On Windows, Docker Desktop can look open while the engine is still blocked.\n' +
    'If Docker Desktop shows "Lingering processes detected", click Stop processes,\n' +
    'or run: wsl --shutdown\n' +
    'Then restart Docker Desktop and wait until "Engine running" before running dev again.'
  );
}

async function waitForDockerAvailable(timeoutMs = 120_000) {
  const startedAt = Date.now();
  let lastMessage = 'Docker is not reachable';

  while (Date.now() - startedAt < timeoutMs) {
    const result = getDockerInfoResult();
    if (result.status === 0) {
      return true;
    }

    lastMessage = getDockerFailureMessage(result);

    if (
      process.platform === 'win32' &&
      Date.now() - startedAt < 15_000
    ) {
      spawnSync('docker', ['desktop', 'start'], {
        cwd: projectRoot,
        stdio: 'ignore',
        shell: true
      });
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  console.error(`[convex] ${lastMessage}`);
  if (process.platform === 'win32') {
    console.error(getWindowsDockerRecoveryHint());
  }

  return false;
}

function runComposeUp() {
  console.log('[convex] Starting self-hosted Convex (docker compose up -d)...');

  const result = spawnSync('docker', ['compose', 'up', '-d'], {
    cwd: projectRoot,
    stdio: 'inherit',
    shell: false,
    env: process.env
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(
      `docker compose up failed (exit ${result.status ?? 'unknown'})`
    );
  }
}

async function waitForBackendHealthy(baseUrl, timeoutMs) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (await isBackendHealthy(baseUrl)) {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, HEALTH_POLL_MS));
  }

  return false;
}

export async function ensureConvexComposeReady() {
  const env = loadProjectEnv();
  const backendUrl = getBackendUrl(env);

  if (await isBackendHealthy(backendUrl)) {
    console.log(`[convex] Backend ready at ${backendUrl}`);
    return;
  }

  if (!isLocalBackendUrl(backendUrl)) {
    console.error(
      `[convex] Backend is not reachable at ${backendUrl}.\n` +
        'Start the remote self-hosted Convex deployment, or point CONVEX_SELF_HOSTED_URL at a running instance.'
    );
    process.exit(1);
  }

  if (!isDockerAvailable()) {
    console.error(
      '[convex] Docker is not running. Self-hosted Convex requires Docker.\n' +
        'Start Docker Desktop (or the Docker daemon), then run dev again.\n' +
        'Or start the stack manually: bun run compose'
    );
    process.exit(1);
  }

  runComposeUp();

  const ready = await waitForBackendHealthy(backendUrl, HEALTH_TIMEOUT_MS);
  if (!ready) {
    console.error(
      `[convex] Timed out after ${HEALTH_TIMEOUT_MS / 1000}s waiting for ${backendUrl}/version.\n` +
        'Check container health: bun run compose:logs (from repo root) or docker compose logs backend in naab-be.'
    );
    process.exit(1);
  }

  console.log(`[convex] Backend ready at ${backendUrl}`);
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  await ensureConvexComposeReady();
}
