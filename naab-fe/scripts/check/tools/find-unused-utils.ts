import { runScopedFindCli } from './shared/scoped-unused-exports';

await runScopedFindCli(
  { scopeLabel: 'utils', pathFilter: 'utils' },
  process.argv.slice(2)
);
