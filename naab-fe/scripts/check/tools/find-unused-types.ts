import { runScopedFindScript } from './shared/scoped-unused-scripts';

await runScopedFindScript('types', process.argv.slice(2));
