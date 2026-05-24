import { useEffect } from 'react';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { getRoutePermission } from '@/constants/core/route-config';
import { usePermissions } from '@/hooks/common/permissions';
import { resolveDeniedRouteRedirectPath } from '@/utils/core/permissions/route-permission-gates';

export function useRoutePermissionRedirect(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const router = useRouter();
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const permissions = usePermissions({ enabled });
  const routePermission = getRoutePermission(pathname);
  const isDenied =
    enabled &&
    permissions.isPermissionsReady &&
    !permissions.canAccess(routePermission);

  useEffect(() => {
    if (!isDenied) return;

    void router.navigate({
      to: resolveDeniedRouteRedirectPath(permissions.permissionsData, pathname),
      replace: true
    });
  }, [isDenied, pathname, permissions.permissionsData, router]);

  return { isDenied };
}
