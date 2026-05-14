import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const packageRoot = fileURLToPath(new URL('../..', import.meta.url));
const convexApiJs = join(packageRoot, 'convex-dist/convex/_generated/api.js');

/**
 * `@convex-be/*` resolves to `convex-dist/convex/*`, which is gitignored and produced by
 * `bun run sync:convex`. Vite may be started without that step (raw `vite`, IDE task, or a
 * clean/git-cleaned tree). Ensure artifacts exist before transform; otherwise resolution fails
 * with "Failed to load url .../api.js".
 */
export function ensureConvexDistPlugin(): Plugin {
  return {
    name: 'naab-ensure-convex-dist',
    apply(_config, env) {
      if (process.argv.includes('preview')) return false;
      return env.command === 'serve' || env.command === 'build';
    },
    configResolved() {
      if (existsSync(convexApiJs)) return;

      const result = spawnSync('bun', ['run', 'sync:convex'], {
        cwd: packageRoot,
        stdio: 'inherit',
        shell: false
      });

      if (result.status !== 0) {
        throw new Error(
          '[naab-fe] sync:convex exited with an error. Fix the output above, then retry.'
        );
      }

      if (!existsSync(convexApiJs)) {
        throw new Error(
          `[naab-fe] Expected Convex stub at ${convexApiJs} after sync:convex. ` +
            'Check that naab-be/convex exists and _generated/api.js is present.'
        );
      }
    }
  };
}
