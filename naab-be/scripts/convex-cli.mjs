import {
  projectRootFrom,
  runMain,
  spawnConvexCliAsync
} from './lib/script-utils.mjs';

const projectRoot = projectRootFrom(import.meta.url);
const args = process.argv.slice(2);

runMain(async () => {
  if (args[0] === 'dev' || args[0] === 'deploy') {
    await import('./write-backend-version.mjs');
  }

  if (args[0] === 'dev') {
    const { ensureConvexComposeReady } = await import('./ensure-convex-compose.mjs');
    await ensureConvexComposeReady(projectRoot);
  }

  spawnConvexCliAsync(projectRoot, args)
    .on('exit', (code, signal) =>
      signal ? process.kill(process.pid, signal) : process.exit(code ?? 1)
    )
    .on('error', (error) => {
      console.error(error);
      process.exit(1);
    });
});
