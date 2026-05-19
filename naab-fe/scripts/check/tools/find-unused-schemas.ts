import { runScopedFindCli } from './shared/scoped-unused-exports';

await runScopedFindCli(
  { scopeLabel: 'schemas', pathFilter: 'schemas' },
  process.argv.slice(2)
);
