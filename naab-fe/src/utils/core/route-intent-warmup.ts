import type { AnyRouter } from '@tanstack/react-router';
import {
  getCurrentStaticRouteDataWarmupPath,
  requestRouteDataWarmup
} from '@/utils/core/route-data-warmup';
import { normalizePathname } from '@/utils/core/pathname';

type RoutePreloadOptions = Parameters<AnyRouter['preloadRoute']>[0];
type SearchRecord = Record<string, unknown>;

function getWarmupTarget(to: string): {
  pathname: string;
  search: SearchRecord;
} {
  const url = new URL(to, 'http://naab.local');
  const search: SearchRecord = {};

  url.searchParams.forEach((value, key) => {
    search[key] = value;
  });

  return {
    pathname: normalizePathname(url.pathname),
    search
  };
}

export function requestRouteIntentWarmup(
  router: AnyRouter,
  to: string | null | undefined
): boolean {
  if (!to) {
    return false;
  }

  void router.preloadRoute({ to } as RoutePreloadOptions).catch(() => {
    void 0;
  });

  const target = getWarmupTarget(to);
  const staticPath = getCurrentStaticRouteDataWarmupPath(target.pathname);
  if (staticPath) {
    requestRouteDataWarmup(staticPath, target.search);
  }

  return true;
}
