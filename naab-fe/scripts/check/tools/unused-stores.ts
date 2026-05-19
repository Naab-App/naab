import { runScopedUnusedChecker } from './shared/scoped-unused-exports';

const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const exitCode = await runScopedUnusedChecker({
  config: { scopeLabel: 'stores', pathFilter: 'stores' },
  verbose,
  reportOnly
});

process.exit(exitCode);
