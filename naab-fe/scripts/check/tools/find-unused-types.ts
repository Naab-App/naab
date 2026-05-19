import { runScopedFindCli } from './shared/scoped-unused-exports';

await runScopedFindCli(
  {
    scopeLabel: '@types',
    pathFilter: '@types',
    includeTypes: true
  },
  process.argv.slice(2)
);
