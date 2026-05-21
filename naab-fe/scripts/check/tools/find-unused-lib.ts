import { runScopedFindScript } from './shared/scoped-unused-scripts';

await runScopedFindScript('lib', process.argv.slice(2));
