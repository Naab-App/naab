import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { projectRootFrom } from './lib/script-utils.mjs';

const projectRoot = projectRootFrom(import.meta.url);
const convexCli = path.join(projectRoot, 'scripts', 'convex-cli.mjs');

function findJsonPayload(output) {
  const trimmed = output.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    // Convex may pretty-print JSON across multiple lines.
  }

  const lines = output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const jsonStartIndex = lines.findIndex(
    (line) => line.startsWith('{') || line.startsWith('[')
  );

  if (jsonStartIndex >= 0) {
    try {
      return JSON.parse(lines.slice(jsonStartIndex).join('\n'));
    } catch {
      // Fall through to single-line scan below.
    }
  }

  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index];
    if (!line.startsWith('{') && !line.startsWith('[')) {
      continue;
    }

    try {
      return JSON.parse(line);
    } catch {
      continue;
    }
  }

  throw new Error(`Could not parse Convex JSON output:\n${output}`);
}

console.log('Running stripAssistantThinkingLevelFromUserPreferences migration...');

const result = spawnSync(
  process.execPath,
  [
    convexCli,
    'run',
    '--push',
    'internal/migrations:stripAssistantThinkingLevelFromUserPreferences',
    '{}'
  ],
  {
    cwd: projectRoot,
    encoding: 'utf8'
  }
);

if (result.stdout) {
  process.stdout.write(result.stdout);
}
if (result.stderr) {
  process.stderr.write(result.stderr);
}

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log(
  JSON.stringify(
    findJsonPayload(result.stdout),
    null,
    2
  )
);
