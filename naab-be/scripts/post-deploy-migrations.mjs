import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { projectRootFrom } from './lib/script-utils.mjs';

const projectRoot = projectRootFrom(import.meta.url);
const convexCli = path.join(projectRoot, 'scripts', 'convex-cli.mjs');

function parseArgs(argv) {
  let clinicId;
  let failOnBlockers = true;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--clinic-id') {
      clinicId = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === '--allow-blockers') {
      failOnBlockers = false;
    }
  }

  return {
    clinicId,
    failOnBlockers,
    convexArgs: clinicId ? JSON.stringify({ clinicId }) : '{}'
  };
}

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

function runConvexFunction(functionPath, args) {
  const result = spawnSync(
    process.execPath,
    [convexCli, 'run', '--push', functionPath, args],
    {
      cwd: projectRoot,
      encoding: 'utf8'
    }
  );

  if (result.status !== 0) {
    if (result.stdout) {
      process.stdout.write(result.stdout);
    }
    if (result.stderr) {
      process.stderr.write(result.stderr);
    }
    process.exit(result.status ?? 1);
  }

  return result.stdout;
}

function logStep(title, payload) {
  console.log(`\n=== ${title} ===`);
  console.log(JSON.stringify(payload, null, 2));
}

const options = parseArgs(process.argv.slice(2));

console.log('Running post-deploy data migrations...');

const stripAssistantThinkingLevelOutput = runConvexFunction(
  'internal/migrations:stripAssistantThinkingLevelFromUserPreferences',
  '{}'
);
logStep(
  'stripAssistantThinkingLevelFromUserPreferences',
  findJsonPayload(stripAssistantThinkingLevelOutput)
);

const stripPatientLinksOutput = runConvexFunction(
  'internal/migrations:stripPatientLinkFields',
  '{}'
);
logStep('stripPatientLinkFields', findJsonPayload(stripPatientLinksOutput));

const repairOutput = runConvexFunction(
  'internal/treatmentPlanMigration:repair',
  options.convexArgs
);
logStep('treatmentPlanMigration.repair', findJsonPayload(repairOutput));

const auditOutput = runConvexFunction(
  'internal/treatmentPlanMigration:audit',
  options.convexArgs
);
const audit = findJsonPayload(auditOutput);
logStep('treatmentPlanMigration.audit', audit);

if (audit.blockerCount > 0) {
  console.error(
    `\nPost-deploy migration finished with ${audit.blockerCount} blocker(s).`
  );
  console.error(
    'Manual follow-up is required. See naab-be/docs/treatment-plan-migration-checklist.md'
  );

  if (options.failOnBlockers) {
    process.exit(1);
  }

  console.warn('Continuing because --allow-blockers was set.');
}

console.log('\nPost-deploy migrations completed successfully.');
