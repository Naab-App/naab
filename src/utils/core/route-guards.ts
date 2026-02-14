import { api } from '@/api';
import type { SessionResponse } from '@/api/auth/types';
import type { MyPermissionsResponse } from '@/api/permissions/types';
import { i18n } from '@/integrations/i18n/config';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import type { EnsureQueryDataOptions } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { toast } from 'sonner';
import type { Permission } from '@/constants/core/permissions';
import { type Route, getRouteType } from '@/constants/core/route-config';
import {
  canAccessRoute,
  hasPermission
} from '@/utils/core/permission-evaluator';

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

  if (!canAccessRoute(routePath, permissionsData)) {
    toast.error(i18n.t('errors.permissionDenied'));
    throw redirect({ to: '/dashboard', replace: true });
  }
}

export interface CachedAppData {
  organizationId: string | null;
  userId: string | null;
  permissionsData: MyPermissionsResponse | null;
}

export function getCachedAppData(): CachedAppData {
  const session = queryClient.getQueryData(api.auth.keys.getSession) as
    | Awaited<ReturnType<typeof api.auth.functions.getSession>>
    | undefined;
  const sessionData = session?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const organizationId = sessionData?.activeOrganizationId ?? null;
  const userId = session?.data?.user?.id ?? null;

  const permissionsData = (
    organizationId && userId
      ? queryClient.getQueryData(
          api.permissions.keys.my({ organizationId, userId })
        )
      : null
  ) as MyPermissionsResponse | null;

  return { organizationId, userId, permissionsData };
}

type PrefetchEntry = [Permission | null, unknown];

function shouldPrefetchEntry(
  permissionsData: MyPermissionsResponse | null,
  permission: Permission | null
): boolean {
  if (permission === null) {
    return true;
  }

  return Boolean(permissionsData && hasPermission(permissionsData, permission));
}

export async function prefetchQueries(
  permissionsData: MyPermissionsResponse | null,
  entries: PrefetchEntry[]
): Promise<void> {
  const prefetches: Array<Promise<unknown>> = [];

  for (const [permission, options] of entries) {
    if (shouldPrefetchEntry(permissionsData, permission)) {
      prefetches.push(
        queryClient.ensureQueryData(options as EnsureQueryDataOptions)
      );
    }
  }

  await Promise.all(prefetches);
}

export async function prefetchCachedAppQueries(
  entries: PrefetchEntry[]
): Promise<void> {
  const { permissionsData } = getCachedAppData();

  await prefetchQueries(permissionsData, entries);
}
