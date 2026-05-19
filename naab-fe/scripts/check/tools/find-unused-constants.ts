import { runScopedFindCli } from './shared/scoped-unused-exports';

await runScopedFindCli(
  { scopeLabel: 'constants', pathFilter: 'constants' },
  process.argv.slice(2)
);
