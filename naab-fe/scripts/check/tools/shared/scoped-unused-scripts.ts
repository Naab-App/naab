import {
  runScopedFindCli,
  runScopedUnusedChecker,
  type ScopedFindConfig
} from './scoped-unused-exports';

const SCOPES = {
  utils: { scopeLabel: 'utils', pathFilter: 'utils' },
  constants: { scopeLabel: 'constants', pathFilter: 'constants' },
  schemas: { scopeLabel: 'schemas', pathFilter: 'schemas' },
  stores: { scopeLabel: 'stores', pathFilter: 'stores' },
  lib: { scopeLabel: 'lib', pathFilter: 'lib' },
  types: { scopeLabel: 'types', pathFilter: 'types' }
} as const satisfies Record<string, ScopedFindConfig>;

export type ScopedUnusedKey = keyof typeof SCOPES;

export function getScopedConfig(key: ScopedUnusedKey): ScopedFindConfig {
  return SCOPES[key];
}

export async function runScopedUnusedScript(key: ScopedUnusedKey): Promise<void> {
  const { verbose, reportOnly } = {
    verbose: process.argv.includes('--verbose'),
    reportOnly: process.argv.includes('--report-only')
  };
  const exitCode = await runScopedUnusedChecker({
    config: getScopedConfig(key),
    verbose,
    reportOnly
  });
  process.exit(exitCode);
}

export async function runScopedFindScript(
  key: ScopedUnusedKey,
  argv: string[]
): Promise<void> {
  await runScopedFindCli(getScopedConfig(key), argv);
}
