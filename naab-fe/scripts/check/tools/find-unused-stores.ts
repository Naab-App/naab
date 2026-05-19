import { runScopedFindCli } from './shared/scoped-unused-exports';

await runScopedFindCli(
  { scopeLabel: 'stores', pathFilter: 'stores' },
  process.argv.slice(2)
);
