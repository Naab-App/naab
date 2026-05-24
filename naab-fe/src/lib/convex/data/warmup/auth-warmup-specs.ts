import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import {
  isAuthWarmupPath,
  normalizeAuthWarmupPath
} from '@/lib/convex/data/warmup/auth-warmup-paths';
import type { WarmupQuerySpec } from '@/lib/convex/data/warmup/prefetch-query-specs';

function asWarmupSpecs(specs: readonly object[]): WarmupQuerySpec[] {
  return specs as WarmupQuerySpec[];
}

function buildSelectClinicWarmupSpecs(): WarmupQuerySpec[] {
  return asWarmupSpecs([
    clinicQueries.list(undefined, true),
    clinicQueries.active(undefined, true)
  ]);
}

export function buildAuthWarmupQuerySpecsForPath(
  pathname: string
): WarmupQuerySpec[] {
  const path = normalizeAuthWarmupPath(pathname);

  if (!isAuthWarmupPath(path)) {
    return [];
  }

  switch (path) {
    case '/select-clinic':
      return buildSelectClinicWarmupSpecs();
    default:
      return [];
  }
}
