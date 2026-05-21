import { useEffect } from 'react';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { getRoutePermission } from '@/constants/core/route-config';
import { usePermissions } from '@/hooks/common/permissions';
import type { PermissionData } from '@/utils/core/permissions/permission-evaluator';
import { resolveDeniedRouteRedirectPath } from '@/utils/core/permissions/route-permission-gates';

interface RoutePermissionRedirectOptions {
  enabled?: boolean;
}

export function useRoutePermissionRedirect(
  options: RoutePermissionRedirectOptions = {}
) {
  const enabled = options.enabled ?? true;
  const router = useRouter();
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const permissions = usePermissions({ enabled });
  const routePermission = getRoutePermission(pathname);
  const isDenied =
    enabled &&
    permissions.isPermissionsReady &&
    !!routePermission &&
    !permissions.canAccess(routePermission);

  useEffect(() => {
    if (!isDenied) return;
    void router.navigate({
      to: resolveDeniedRouteRedirectPath(
        permissions.permissionsData as PermissionData | null | undefined,
        pathname
      ),
      replace: true
    });
  }, [isDenied, pathname, permissions.permissionsData, router]);

  return { isDenied };
}
