import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseEnvFile } from './lib/parse-env-file.mjs';
import { projectRootFrom } from './lib/script-utils.mjs';
import {
  getBackendUrl,
  HEALTH_TIMEOUT_MS,
  isBackendHealthy,
  isLocalBackendUrl,
  waitForBackendHealthy
} from '../../scripts/lib/backend-health.mjs';

const projectRoot = projectRootFrom(import.meta.url);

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

function isDockerAvailable() {
  const result = spawnSync('docker', ['info'], {
    cwd: projectRoot,
    stdio: 'ignore',
    shell: false
  });

  return result.status === 0;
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
