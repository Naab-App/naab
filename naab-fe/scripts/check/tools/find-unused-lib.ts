import { runScopedFindCli } from './shared/scoped-unused-exports';

await runScopedFindCli(
  { scopeLabel: 'lib', pathFilter: 'src/lib' },
  process.argv.slice(2)
);
