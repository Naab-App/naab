import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import { GC_TIME } from '@/lib/convex/query-timing';
import type { QueryClient } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import type { Route } from '@/constants/core/route-config';
import {
  getRoutePermission,
  getRoutePermissionRedirectPath
} from '@/constants/core/route-config';
import {
  type PermissionData,
  canAccess
} from '@/utils/core/permissions/permission-evaluator';

export function canAccessRoutePath(
  data: PermissionData | null | undefined,
  pathname: string
): boolean {
  return canAccess(data, getRoutePermission(pathname));
}

export function resolveDeniedRouteRedirectPath(
  data: PermissionData | null | undefined,
  pathname: string
): Route {
  const fallbackPath = getRoutePermissionRedirectPath(pathname);
  if (fallbackPath && canAccessRoutePath(data, fallbackPath)) {
    return fallbackPath;
  }

  return '/';
}

async function fetchRoutePermissionData(
  queryClient: QueryClient
): Promise<PermissionData | undefined> {
  return await queryClient.fetchQuery({
    ...staffQueries.context(undefined, true),
    staleTime: 0,
    gcTime: GC_TIME.SHORT
  });
}

export async function assertRoutePermission(
  queryClient: QueryClient,
  pathname: string
): Promise<void> {
  const routePermission = getRoutePermission(pathname);
  if (!routePermission) {
    return;
  }

  const permissionData = await fetchRoutePermissionData(queryClient).catch(
    () => undefined
  );
  if (canAccess(permissionData, routePermission)) {
    return;
  }

  throw redirect({
    to: resolveDeniedRouteRedirectPath(permissionData, pathname),
    replace: true
  });
}
