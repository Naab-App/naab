import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');
const args = process.argv.slice(2);
const env = { ...process.env };
const command = args[0];

if (command === 'dev' || command === 'deploy') {
  await import('./write-backend-version.mjs');
}

function findNodeModulePath(...segments) {
  let dir = projectRoot;

  while (true) {
    const candidate = path.join(dir, 'node_modules', ...segments);
    if (existsSync(candidate)) {
      return candidate;
    }

    const parent = path.dirname(dir);
    if (parent === dir) {
      return candidate;
    }

    dir = parent;
  }
}

const convexCli = findNodeModulePath('convex', 'bin', 'main.js');

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) {
    return;
  }

  for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) {
      continue;
    }

    const [, key, rawValue] = match;
    const value = rawValue.trim();
    const quote = value[0];
    const unquotedValue =
      (quote === '"' || quote === "'") && value.endsWith(quote)
        ? value.slice(1, -1)
        : rawValue;

    env[key] ??= unquotedValue;
  }
}

loadEnvFile(path.join(projectRoot, '.env'));

if (process.platform === 'win32') {
  // Windows Application Control can block Convex's downloaded backend from
  // %LOCALAPPDATA%. Keep the cache under the project so the backend can run.
  const localAppData = path.join(projectRoot, '.convex', 'cache');
  mkdirSync(localAppData, { recursive: true });
  env.LOCALAPPDATA = localAppData;
}

const child = spawn(process.execPath, [convexCli, ...args], {
  cwd: projectRoot,
  env,
  stdio: 'inherit'
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});

child.on('error', (error) => {
  console.error(error);
  process.exit(1);
});
