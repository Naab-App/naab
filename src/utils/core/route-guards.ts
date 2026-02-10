import type { EnsureQueryDataOptions, QueryKey } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { toast } from 'sonner';

import { api } from '@/api';
import type { SessionResponse } from '@/api/auth';
import type { MyPermissionsResponse } from '@/api/permissions/types';
import type { Permission } from '@/constants/core/permissions';
import {
  getRouteAnyPermissions,
  getRoutePermission,
  getRouteType
} from '@/constants/core/route-config';
import { i18n } from '@/integrations/i18n';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import type { FileRouteTypes } from '@/routeTree.gen';

type Route = FileRouteTypes['fullPaths'];

export interface SessionProperties {
  user?: NonNullable<SessionResponse['data']>['user'];
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  activeOrganizationId?: string;
}

async function fetchSessionProperties(): Promise<SessionProperties> {
  const sessionResponse = await queryClient.fetchQuery({
    queryKey: api.auth.keys.getSession,
    queryFn: api.auth.functions.getSession,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 30,
    retry: false
  });

  const sessionData = sessionResponse?.data;
  const sessionUser = sessionData?.user;

  return {
    user: sessionUser,
    isAuthenticated: !!sessionUser,
    isEmailVerified: !!sessionUser?.emailVerified,
    activeOrganizationId:
      sessionData?.session?.activeOrganizationId ?? undefined
  };
}

export async function guardRoute(routePath: Route) {
  const session = await fetchSessionProperties();
  const routeType = getRouteType(routePath);

  switch (routeType) {
    case 'guest':
      if (session.isAuthenticated && session.isEmailVerified) {
        const target = session.activeOrganizationId
          ? '/dashboard'
          : '/select-clinic';
        throw redirect({ to: target, replace: true });
      }
      return;
    case 'setup':
      if (!session.isAuthenticated) {
        throw redirect({ to: '/sign-in', replace: true });
      }
      return;
    case 'protected':
      if (!session.isAuthenticated) {
        throw redirect({ to: '/sign-in', replace: true });
      }
      if (!session.isEmailVerified) {
        throw redirect({ to: '/verify-email', replace: true });
      }
      if (!session.activeOrganizationId) {
        throw redirect({ to: '/select-clinic', replace: true });
      }

      await checkRoutePermission(routePath, session);
  }
}

async function checkRoutePermission(
  routePath: Route,
  session: SessionProperties
) {
  const requiredPermission = getRoutePermission(routePath);
  const anyPermissions = getRouteAnyPermissions(routePath);
  if (!requiredPermission && (!anyPermissions || anyPermissions.length === 0)) {
    return;
  }

  const activeOrganizationId = session.activeOrganizationId;
  if (!activeOrganizationId) {
    throw redirect({ to: '/select-clinic', replace: true });
  }

  const permissionsData = await queryClient.ensureQueryData(
    api.permissions.queryOptions.my({
      organizationId: activeOrganizationId,
      userId: session.user?.id ?? null
    })
  );

  if (!permissionsData) {
    toast.error(i18n.t('errors.permissionDenied'));
    throw redirect({ to: '/dashboard', replace: true });
  }

  const hasRequiredPermission = requiredPermission
    ? hasPermission(permissionsData, requiredPermission)
    : false;
  const hasAnyRequiredPermission =
    anyPermissions && anyPermissions.length > 0
      ? anyPermissions.some((permission) =>
          hasPermission(permissionsData, permission)
        )
      : false;

  if (!hasRequiredPermission && !hasAnyRequiredPermission) {
    toast.error(i18n.t('errors.permissionDenied'));
    throw redirect({ to: '/dashboard', replace: true });
  }
}

function hasPermission(
  permissionsData: MyPermissionsResponse,
  permission: Permission
) {
  return (
    permissionsData.isOwner || permissionsData.permissions.includes(permission)
  );
}

export async function prefetchIfAllowed<
  TQueryFnData = unknown,
  TError = Error,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey
>(
  permissionsData: MyPermissionsResponse | null,
  permission: Permission,
  queryOptions: EnsureQueryDataOptions<TQueryFnData, TError, TData, TQueryKey>
): Promise<TData | undefined> {
  if (permissionsData && hasPermission(permissionsData, permission))
    return queryClient.ensureQueryData(queryOptions);
}
