import { runScopedFindScript } from './shared/scoped-unused-scripts';

await runScopedFindScript('schemas', process.argv.slice(2));
