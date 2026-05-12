/**
 * Copies `convex/` from the naab-be workspace into an ignored temp source, applies FE-only tweaks needed for
 * declaration emit + layout, regenerates `convex-dist/`, and copies `_generated` artifacts
 * so `tsc` resolves `@convex-be/*` without compiling backend `.ts` in the app program.
 *
 * Usage:
 *   bun run scripts/sync-convex-from-be.ts
 *
 * Override source directory:
 *   CONVEX_BE_CONVEX_DIR=/path/to/naab-be/convex bun run scripts/sync-convex-from-be.ts
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { resolve } from 'node:path';

const repoRoot = resolve(import.meta.dir, '..');
const monorepoRoot = resolve(repoRoot, '..');
const defaultSource = resolve(monorepoRoot, 'naab-be', 'convex');
const source = process.env.CONVEX_BE_CONVEX_DIR ?? defaultSource;
const generatedSourceRoot = resolve(repoRoot, '.convex-source');
const dest = resolve(generatedSourceRoot, 'convex');
const dist = resolve(repoRoot, 'convex-dist');

if (!existsSync(source)) {
  console.error(`Convex source not found: ${source}`);
  console.error(
    'Set CONVEX_BE_CONVEX_DIR to the naab-be/convex directory (absolute or relative to cwd).'
  );
  process.exit(1);
}

rmSync(generatedSourceRoot, { recursive: true, force: true });
mkdirSync(generatedSourceRoot, { recursive: true });
cpSync(source, dest, { recursive: true });

const syncedBeSharedErrors = resolve(dest, 'lib', 'shared');
rmSync(syncedBeSharedErrors, { recursive: true, force: true });

applyFeOnlyConvexPatches(dest);
rmSync(dist, { recursive: true, force: true });

await runCommand(['bunx', 'tsc', '-p', 'tsconfig.convex-emit.json']);
await runCommand(['bun', 'run', 'scripts/copy-convex-generated-to-dist.ts']);

process.stdout.write(
  `Synced Convex tree from:\n  ${source}\n→ ${dest}\n` +
    `Regenerated convex-dist/ and copied _generated into convex-dist/convex/_generated/\n`
);

function applyFeOnlyConvexPatches(convexRoot: string) {
  const accountDeletion = resolve(convexRoot, 'accountDeletion.ts');
  let ad = readFileSync(accountDeletion, 'utf8');
  if (!ad.includes("from './_generated/dataModel'")) {
    ad = ad.replace(
      "import { formatUserDisplayName } from './model/users';",
      "import { formatUserDisplayName } from './model/users';\nimport type { Id } from './_generated/dataModel';"
    );
  }
  ad = ad.replace(
    '    const owners = [];',
    `    const owners: Array<{
      id: Id<'clinicMembers'>;
      userId: Id<'users'>;
      name: string;
      email: string;
      image: string | null;
      color: string | null;
      organizationId: Id<'clinics'>;
      organizationName: string;
      role: string;
    }> = [];`
  );
  writeFileSync(accountDeletion, ad, 'utf8');

  const treasuryPath = resolve(convexRoot, 'treasury.ts');
  let tr = readFileSync(treasuryPath, 'utf8');
  tr = tr.replace(
    /^interface TransactionRow \{/m,
    'export interface TransactionRow {'
  );
  writeFileSync(treasuryPath, tr, 'utf8');

  const configPath = resolve(convexRoot, 'convex.config.ts');
  writeFileSync(
    configPath,
    [
      "import { defineApp } from 'convex/server';",
      '',
      'const app: ReturnType<typeof defineApp> = defineApp();',
      '',
      'export default app;',
      ''
    ].join('\n'),
    'utf8'
  );

  const sesOtpPath = resolve(convexRoot, 'model', 'auth', 'sesOtp.ts');
  let ses = readFileSync(sesOtpPath, 'utf8');
  if (
    ses.includes('crypto.getRandomValues(bytes);') &&
    !ses.includes("Parameters<Crypto['getRandomValues']>")
  ) {
    ses = ses.replace(
      'crypto.getRandomValues(bytes);',
      `globalThis.crypto.getRandomValues(
        bytes as Parameters<Crypto['getRandomValues']>[0]
      );`
    );
  }
  writeFileSync(sesOtpPath, ses, 'utf8');
}

async function runCommand(command: string[]) {
  const child = Bun.spawn(command, {
    cwd: repoRoot,
    stdout: 'inherit',
    stderr: 'inherit'
  });
  const exitCode = await child.exited;

  if (exitCode !== 0) {
    process.exit(exitCode);
  }
}
