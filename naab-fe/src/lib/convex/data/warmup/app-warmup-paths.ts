import {
  APP_WARMUP_PATHS,
  type AppWarmupPath,
  isAppWarmupPath,
  normalizeWarmupPathname as normalizeAppWarmupPath
} from '@naab/shared/warmup-paths';

export {
  APP_WARMUP_PATHS,
  type AppWarmupPath,
  isAppWarmupPath,
  normalizeAppWarmupPath
};

const IDLE_APP_WARMUP_PATH_EXCLUDES = new Set<AppWarmupPath>(['/profile']);

/** All table routes prefetched while idle on dashboard (matches legacy idle warmup). */
export function getIdleAppWarmupPaths(): readonly AppWarmupPath[] {
  return APP_WARMUP_PATHS.filter((path) => !IDLE_APP_WARMUP_PATH_EXCLUDES.has(path));
}
