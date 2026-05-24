import type { AppWarmupPath } from '@/lib/convex/data/warmup/app-warmup-paths';
import { loadAppRouteData } from '@/utils/core/loaders/app-route-data';

/** TanStack Router loader factory: prefetch table-page queries for one route. */
export function createAppTableRouteLoader(pathname: AppWarmupPath) {
  return () => loadAppRouteData(pathname);
}
