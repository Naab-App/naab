import { buildScopedReport, runScopedUnusedChecker } from './shared/scoped-unused-exports';

const verbose = process.argv.includes('--verbose');
const reportOnly = process.argv.includes('--report-only');

const exitCode = await runScopedUnusedChecker({
  config: { scopeLabel: 'utils', pathFilter: 'utils' },
  verbose,
  reportOnly
});

process.exit(exitCode);
