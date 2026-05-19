import { useEffect, useMemo } from 'react';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { getRoutePermission } from '@/constants/core/route-config';
import { usePermissions } from '@/hooks/common/permissions';
import { resolveDeniedRouteRedirectPath } from '@/utils/core/permissions/route-permission-gates';

interface RoutePermissionRedirectOptions {
  enabled?: boolean;
}

export function useRoutePermissionRedirect(
  options?: RoutePermissionRedirectOptions
) {
  const router = useRouter();
  const isEnabled = options?.enabled ?? true;
  const permissions = usePermissions({ enabled: isEnabled });
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const routePermission = useMemo(
    () => getRoutePermission(currentPathname),
    [currentPathname]
  );
  const isDenied =
    isEnabled &&
    permissions.isPermissionsReady &&
    !!routePermission &&
    !permissions.canAccess(routePermission);

  useEffect(() => {
    if (!isEnabled || !isDenied) {
      return;
    }

    void router.navigate({
      to: resolveDeniedRouteRedirectPath(
        permissions.permissionsData,
        currentPathname
      ),
      replace: true
    });
  }, [
    currentPathname,
    isDenied,
    isEnabled,
    permissions.permissionsData,
    router
  ]);

  return {
    isDenied
  };
}
