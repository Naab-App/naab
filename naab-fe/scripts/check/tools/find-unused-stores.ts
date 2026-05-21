import { runScopedFindScript } from './shared/scoped-unused-scripts';

await runScopedFindScript('stores', process.argv.slice(2));
