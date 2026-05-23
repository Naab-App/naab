import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnvFile } from './parse-env-file.mjs';

const DEFAULT_PROJECT_ENV_FILES = ['.env', '.env.local'];

export function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

export function runMain(main) {
  Promise.resolve(main()).catch((error) => {
    console.error(errorMessage(error));
    process.exit(1);
  });
}

export function projectRootFrom(metaUrl, levelsUp = 1) {
  return path.resolve(path.dirname(fileURLToPath(metaUrl)), ...Array(levelsUp).fill('..'));
}

export function loadProjectEnv(projectRoot, options = {}) {
  const fileNames = options.files ?? DEFAULT_PROJECT_ENV_FILES;
  const env = { ...process.env };

  for (const fileName of fileNames) {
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

export function findNodeModulePath(projectRoot, ...segments) {
  for (let dir = projectRoot; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, 'node_modules', ...segments);
    if (existsSync(candidate)) {
      return candidate;
    }

    const parent = path.dirname(dir);
    if (parent === dir) {
      return candidate;
    }
  }
}

export function convexCliPath(projectRoot) {
  return findNodeModulePath(projectRoot, 'convex', 'bin', 'main.js');
}

export function buildConvexCliEnv(projectRoot) {
  const env = loadProjectEnv(projectRoot);

  if (process.platform === 'win32') {
    env.LOCALAPPDATA = path.join(projectRoot, '.convex', 'cache');
    mkdirSync(env.LOCALAPPDATA, { recursive: true });
  }

  return env;
}

export function spawnConvexCliSync(projectRoot, args, options = {}) {
  return spawnSync(process.execPath, [convexCliPath(projectRoot), ...args], {
    cwd: projectRoot,
    env: buildConvexCliEnv(projectRoot),
    stdio: options.stdio ?? 'inherit'
  });
}

export function spawnConvexCliAsync(projectRoot, args) {
  return spawn(process.execPath, [convexCliPath(projectRoot), ...args], {
    cwd: projectRoot,
    env: buildConvexCliEnv(projectRoot),
    stdio: 'inherit'
  });
}

export function exitFromSpawnResult(result) {
  if (result.error) {
    throw result.error;
  }

  if (result.signal) {
    process.kill(process.pid, result.signal);
    return;
  }

  process.exit(result.status ?? 1);
}
