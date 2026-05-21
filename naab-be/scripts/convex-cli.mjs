import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnvFile } from './lib/parse-env-file.mjs';
import { projectRootFrom } from './lib/script-utils.mjs';

const projectRoot = projectRootFrom(import.meta.url);
const args = process.argv.slice(2);
const env = { ...process.env };

if (args[0] === 'dev' || args[0] === 'deploy') {
  await import('./write-backend-version.mjs');
}

if (args[0] === 'dev') {
  const { ensureConvexComposeReady } = await import('./ensure-convex-compose.mjs');
  await ensureConvexComposeReady();
}

function findNodeModulePath(...segments) {
  for (let dir = projectRoot; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, 'node_modules', ...segments);
    if (existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return candidate;
  }
}

const envFile = path.join(projectRoot, '.env');
if (existsSync(envFile)) {
  for (const [key, value] of parseEnvFile(readFileSync(envFile, 'utf8'))) {
    env[key] ??= value;
  }
}

if (process.platform === 'win32') {
  env.LOCALAPPDATA = path.join(projectRoot, '.convex', 'cache');
  mkdirSync(env.LOCALAPPDATA, { recursive: true });
}

spawn(process.execPath, [findNodeModulePath('convex', 'bin', 'main.js'), ...args], {
  cwd: projectRoot,
  env,
  stdio: 'inherit'
})
  .on('exit', (code, signal) =>
    signal ? process.kill(process.pid, signal) : process.exit(code ?? 1)
  )
  .on('error', (error) => {
    console.error(error);
    process.exit(1);
  });
