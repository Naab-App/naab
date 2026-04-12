import { api, isLoggingOut } from '@/api';
import type { SessionResponse } from '@/api/auth/types';
import type { MyPermissionsResponse } from '@/api/permissions/types';
import { i18n } from '@/integrations/i18n/config';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { performSignInEntryCleanup } from '@/lib/logout';
import type { EnsureQueryDataOptions, QueryKey } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { toast } from 'sonner';
import type { Permission } from '@/constants/core/permissions';
import { type Route, getRouteType } from '@/constants/core/route-config';
import {
  isInvalidActiveOrganizationError,
  recoverInvalidActiveOrganization
} from '@/utils/common/active-organization-recovery';
import {
  canAccessRoute,
  hasPermission
} from '@/utils/core/permission-evaluator';
import { hasWaitlistAdminBypass } from '@/utils/core/waitlist-admin-bypass';

export function ensureQueryDataWithRevalidation<
  TQueryFnData = unknown,
  TError = unknown,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey
>(options: EnsureQueryDataOptions<TQueryFnData, TError, TData, TQueryKey>) {
  return queryClient.ensureQueryData({
    ...options,
    revalidateIfStale: options.revalidateIfStale ?? true
  });
}

export function ensureQueryDataCached<
  TQueryFnData = unknown,
  TError = unknown,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey
>(options: EnsureQueryDataOptions<TQueryFnData, TError, TData, TQueryKey>) {
  return queryClient.ensureQueryData({
    ...options,
    revalidateIfStale: options.revalidateIfStale ?? false
  });
}

export interface SessionProperties {
  user?: NonNullable<SessionResponse['data']>['user'];
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  activeOrganizationId?: string;
}

function getSessionPropertiesFromResponse(
  sessionResponse: SessionResponse | undefined
): SessionProperties {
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

async function fetchSessionProperties(): Promise<SessionProperties> {
  const sessionResponse = await queryClient.fetchQuery({
    ...api.auth.queryOptions.session(),
    queryFn: api.auth.functions.getFreshSession,
    staleTime: 0,
    retry: false
  });

  return getSessionPropertiesFromResponse(sessionResponse);
}

function getCachedSessionProperties(): SessionProperties | null {
  const cachedSession = queryClient.getQueryData(api.auth.keys.getSession) as
    | SessionResponse
    | undefined;
  if (!cachedSession) {
    return null;
  }

  return getSessionPropertiesFromResponse(cachedSession);
}

function getVerifyEmailSearch(
  session: SessionProperties
): { email: string } | undefined {
  const email = session.user?.email;
  if (!email) {
    return undefined;
  }

  return { email };
}

function readIsSuperAdmin(
  user: SessionProperties['user']
): boolean {
  if (!user || typeof user !== 'object') {
    return false;
  }

  return (
    'isSuperAdmin' in user &&
    (user as { isSuperAdmin?: boolean }).isSuperAdmin === true
  );
}

function assertSuperAdminAccess(session: SessionProperties): void {
  if (!session.isAuthenticated) {
    throw redirect({ to: '/sign-in', replace: true });
  }
  if (!session.isEmailVerified) {
    throw redirect({
      to: '/verify-email',
      search: getVerifyEmailSearch(session),
      replace: true
    });
  }
  if (!readIsSuperAdmin(session.user)) {
    toast.error(i18n.t('admin.replays.accessDenied'));
    throw redirect({ to: '/', replace: true });
  }
}

export function guardRoute(routePath: Route): void | Promise<void> {
  if (!hasWaitlistAdminBypass()) {
    if (routePath === '/waitlist' || routePath === '/iamadmin') {
      return;
    }

    throw redirect({ to: '/waitlist', replace: true });
  }

  if (routePath === '/sign-in') {
    const session = getCachedSessionProperties();
    // Only run cleanup when user is not authenticated (e.g. navigating to sign-in after 401).
    // Skip when authenticated — they may be prefetching for logout; we must not log them out.
    if (!session?.isAuthenticated) {
      return performSignInEntryCleanup();
    }

    return;
  }

  if (isLoggingOut()) return;
  if (routePath === '/oauth-callback') return;

  const routeType = getRouteType(routePath);
  const cachedSession = getCachedSessionProperties();

  switch (routeType) {
    case 'public':
      return;
    case 'guest': {
      const session = cachedSession;
      if (session?.isAuthenticated && session.isEmailVerified) {
        const target = session.activeOrganizationId ? '/' : '/select-clinic';
        throw redirect({ to: target, replace: true });
      }

      if (session) {
        return;
      }

      return (async () => {
        const asyncSession = await fetchSessionProperties();
        if (asyncSession.isAuthenticated && asyncSession.isEmailVerified) {
          const target = asyncSession.activeOrganizationId
            ? '/'
            : '/select-clinic';
          throw redirect({ to: target, replace: true });
        }
      })();
    }
    case 'setup': {
      const session = cachedSession;
      if (session) {
        if (!session.isAuthenticated) {
          throw redirect({ to: '/sign-in', replace: true });
        }

        return;
      }

      return (async () => {
        const asyncSession = await fetchSessionProperties();
        if (!asyncSession.isAuthenticated) {
          throw redirect({ to: '/sign-in', replace: true });
        }
      })();
    }
    case 'superAdmin': {
      const session = cachedSession;

      if (session) {
        assertSuperAdminAccess(session);

        return;
      }

      return (async () => {
        const asyncSession = await fetchSessionProperties();
        assertSuperAdminAccess(asyncSession);
      })();
    }
    case 'protected': {
      const session = cachedSession;

      if (session) {
        if (!session.isAuthenticated) {
          throw redirect({ to: '/sign-in', replace: true });
        }
        if (!session.isEmailVerified) {
          throw redirect({
            to: '/verify-email',
            search: getVerifyEmailSearch(session),
            replace: true
          });
        }
        if (!session.activeOrganizationId) {
          throw redirect({ to: '/select-clinic', replace: true });
        }

        const permissionResult = checkRoutePermissionSync(routePath, session);
        if (permissionResult instanceof Promise) {
          return permissionResult;
        }

        return;
      }

      return (async () => {
        const asyncSession = await fetchSessionProperties();
        if (!asyncSession.isAuthenticated) {
          throw redirect({ to: '/sign-in', replace: true });
        }
        if (!asyncSession.isEmailVerified) {
          throw redirect({
            to: '/verify-email',
            search: getVerifyEmailSearch(asyncSession),
            replace: true
          });
        }
        if (!asyncSession.activeOrganizationId) {
          throw redirect({ to: '/select-clinic', replace: true });
        }

        await checkRoutePermissionAsync(routePath, asyncSession);
      })();
    }
  }
}

function checkRoutePermissionSync(
  routePath: Route,
  session: SessionProperties
): boolean | Promise<void> {
  const activeOrganizationId = session.activeOrganizationId;
  if (!activeOrganizationId) {
    throw redirect({ to: '/select-clinic', replace: true });
  }

  const cachedPermissions =
    (queryClient.getQueryData(
      api.permissions.keys.my({
        organizationId: activeOrganizationId,
        userId: session.user?.id ?? null
      })
    ) as MyPermissionsResponse | undefined) ?? null;

  if (cachedPermissions) {
    if (!canAccessRoute(routePath, cachedPermissions)) {
      toast.error(i18n.t('errors.permissionDenied'));
      throw redirect({ to: '/', replace: true });
    }

    return true;
  }

  return checkRoutePermissionAsync(routePath, session);
}

async function checkRoutePermissionAsync(
  routePath: Route,
  session: SessionProperties
) {
  const activeOrganizationId = session.activeOrganizationId;
  if (!activeOrganizationId) {
    throw redirect({ to: '/select-clinic', replace: true });
  }

  let permissionsData: MyPermissionsResponse;

  try {
    permissionsData = await ensureQueryDataWithRevalidation(
      api.permissions.queryOptions.my({
        organizationId: activeOrganizationId,
        userId: session.user?.id ?? null
      })
    );
  } catch (error) {
    if (isInvalidActiveOrganizationError(error)) {
      await recoverInvalidActiveOrganization();
      toast.error(i18n.t('errors.codes.NO_ACTIVE_ORGANIZATION'));
      throw redirect({ to: '/select-clinic', replace: true });
    }

    throw error;
  }

  if (!permissionsData || !canAccessRoute(routePath, permissionsData)) {
    toast.error(i18n.t('errors.permissionDenied'));
    throw redirect({ to: '/', replace: true });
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
        ensureQueryDataWithRevalidation(options as EnsureQueryDataOptions)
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
