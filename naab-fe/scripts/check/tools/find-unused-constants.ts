import { runScopedFindScript } from './shared/scoped-unused-scripts';

await runScopedFindScript('constants', process.argv.slice(2));
