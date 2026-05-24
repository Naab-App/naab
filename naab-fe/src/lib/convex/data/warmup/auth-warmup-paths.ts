import {
  AUTH_WARMUP_PATHS,
  type AuthWarmupPath,
  isAuthWarmupPath,
  normalizeWarmupPathname as normalizeAuthWarmupPath
} from '@naab/shared/warmup-paths';

export {
  AUTH_WARMUP_PATHS,
  type AuthWarmupPath,
  isAuthWarmupPath,
  normalizeAuthWarmupPath
};

export function getIdleAuthWarmupPaths(): readonly AuthWarmupPath[] {
  return AUTH_WARMUP_PATHS;
}
