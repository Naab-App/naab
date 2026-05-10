import { useEffect, useMemo } from 'react';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { getRoutePermission } from '@/constants/core/route-config';
import { usePermissions } from '@/hooks/common/permissions';
import { resolveDeniedRouteRedirectPath } from '@/utils/core/route-permission-gates';

export function useRoutePermissionRedirect() {
  const router = useRouter();
  const permissions = usePermissions();
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const routePermission = useMemo(
    () => getRoutePermission(currentPathname),
    [currentPathname]
  );
  const isDenied =
    permissions.isPermissionsReady &&
    !!routePermission &&
    !permissions.canAccess(routePermission);

  useEffect(() => {
    if (!isDenied) {
      return;
    }

    void router.navigate({
      to: resolveDeniedRouteRedirectPath(
        permissions.permissionsData,
        currentPathname
      ),
      replace: true
    });
  }, [currentPathname, isDenied, permissions.permissionsData, router]);

  return {
    isDenied
  };
}
