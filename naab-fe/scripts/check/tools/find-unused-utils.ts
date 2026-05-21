import { runScopedFindScript } from './shared/scoped-unused-scripts';

await runScopedFindScript('utils', process.argv.slice(2));
