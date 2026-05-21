import type { SessionProperties } from '@/@types/core/utils/route-guards';
import {
  fetchFreshConvexAuthSession,
  getCachedConvexAuthSession,
  isClientLogoutInProgress,
  isSignInRouteCleanupDone,
  isSignInSubmitInProgressActive,
  markSignInRouteCleanupDone,
  performSignInEntryCleanup,
  scheduleConvexAuthSessionRefresh,
  waitForAuthenticatedConvexAuthSession
} from '@/lib/convex/auth-session';
import { convexClient, queryClient } from '@/lib/convex/client';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics/types';
import { router } from '@/lib/routing/app-router';
import { redirect } from '@tanstack/react-router';
import { type Route, getRouteType } from '@/constants/core/route-config';
import { isBrowserOffline } from '@/utils/common/network-status';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex/convex-setup-entry';
import { normalizePathname } from '@/utils/core/pathname';

export type { SessionProperties } from '@/@types/core/utils/route-guards';

type ConvexAuthSession = Awaited<
  ReturnType<typeof fetchFreshConvexAuthSession>
>;

function toSessionUser(
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    isSuperAdmin?: boolean;
  } | null
): SessionProperties['user'] {
  return user
    ? {
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        isSuperAdmin: user.isSuperAdmin === true
      }
    : undefined;
}

function toSessionProperties(
  session: ConvexAuthSession,
  activeOrganizationId?: string
): SessionProperties {
  return {
    user: toSessionUser(session.user),
    isAuthenticated: session.isAuthenticated,
    isEmailVerified: !!session.user?.emailVerified,
    activeOrganizationId
  };
}

function getConvexSessionPropertiesFromCache(): SessionProperties | null {
  const session = getCachedConvexAuthSession();
  if (!session) {
    return null;
  }

  return toSessionProperties(
    session,
    session.user ? getCachedActiveOrganizationId() : undefined
  );
}

function getCachedActiveOrganizationId(): string | undefined {
  const activeClinic = queryClient.getQueryData<ActiveClinicResponse | null>(
    clinicQueries.active(undefined, true).queryKey
  );

  return activeClinic?.id ?? undefined;
}

let activeClinicRefreshInFlight: Promise<unknown> | null = null;

function scheduleActiveClinicRefresh(): void {
  if (!convexClient || isBrowserOffline()) {
    return;
  }

  if (activeClinicRefreshInFlight) {
    return;
  }

  activeClinicRefreshInFlight = queryClient
    .fetchQuery({
      ...clinicQueries.active(undefined, true)
    })
    .catch(() => undefined)
    .finally(() => {
      activeClinicRefreshInFlight = null;
    });
}

async function fetchConvexActiveOrganizationId(): Promise<string | undefined> {
  const cachedOrganizationId = getCachedActiveOrganizationId();
  if (!convexClient || isBrowserOffline()) {
    return cachedOrganizationId;
  }

  if (cachedOrganizationId !== undefined) {
    return cachedOrganizationId;
  }

  try {
    const activeClinic = await queryClient.fetchQuery({
      ...clinicQueries.active(undefined, true)
    });

    return activeClinic?.id ?? undefined;
  } catch {
    return undefined;
  }
}

function scheduleConvexRouteSessionRefresh(): void {
  scheduleConvexAuthSessionRefresh();
  scheduleActiveClinicRefresh();
}

function scheduleActiveOrganizationGuard(session: SessionProperties): void {
  if (session.activeOrganizationId || isBrowserOffline()) {
    return;
  }

  void (async () => {
    const organizationId = await fetchConvexActiveOrganizationId();
    if (organizationId) {
      await router.invalidate();

      return;
    }

    if (isBrowserOffline()) {
      return;
    }

    try {
      const target = await resolveConvexSetupEntryPath();
      await router.navigate({ to: target, replace: true });
    } catch {
      await router.navigate({ to: '/select-clinic', replace: true });
    }
  })();
}

async function fetchConvexSessionProperties(): Promise<SessionProperties> {
  const session = await fetchFreshConvexAuthSession({ forceNetwork: true });
  const activeOrganizationId =
    session.isAuthenticated && session.user
      ? await fetchConvexActiveOrganizationId()
      : undefined;

  return toSessionProperties(session, activeOrganizationId);
}

async function getConvexRouteSession(): Promise<SessionProperties> {
  const cachedSession = getConvexSessionPropertiesFromCache();

  if (!cachedSession) {
    if (isBrowserOffline()) {
      return toSessionProperties({
        isAuthenticated: false,
        user: null
      });
    }

    return await fetchConvexSessionProperties();
  }

  const session: SessionProperties = cachedSession.isAuthenticated
    ? {
        ...cachedSession,
        activeOrganizationId:
          cachedSession.activeOrganizationId ?? getCachedActiveOrganizationId()
      }
    : cachedSession;

  scheduleConvexRouteSessionRefresh();

  return session;
}

function getVerifyEmailSearch(
  session: SessionProperties
): { email: string } | undefined {
  const email = session.user?.email;

  return email ? { email } : undefined;
}

function readIsSuperAdmin(user: SessionProperties['user']): boolean {
  return (
    !!user &&
    typeof user === 'object' &&
    'isSuperAdmin' in user &&
    (user as { isSuperAdmin?: boolean }).isSuperAdmin === true
  );
}

function assertAuthenticated(session: SessionProperties): void {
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
}

function assertSuperAdminAccess(session: SessionProperties): void {
  assertAuthenticated(session);

  if (!readIsSuperAdmin(session.user)) {
    throw redirect({ to: '/', replace: true });
  }
}

async function guardSignInRoute(): Promise<void> {
  const cachedSession = getConvexSessionPropertiesFromCache();
  const session = cachedSession?.isAuthenticated
    ? cachedSession
    : isBrowserOffline()
      ? (cachedSession ??
        toSessionProperties({
          isAuthenticated: false,
          user: null
        }))
      : await fetchConvexSessionProperties();
  const skipCleanup =
    session.isAuthenticated ||
    isSignInSubmitInProgressActive() ||
    isSignInRouteCleanupDone();

  if (skipCleanup) {
    return;
  }

  await performSignInEntryCleanup();
  markSignInRouteCleanupDone();
}

function guardConvexRoute(routePath: Route): void | Promise<void> {
  const routeType = getRouteType(routePath);
  const cachedSession = getConvexSessionPropertiesFromCache();

  switch (routeType) {
    case 'public':
      return;
    case 'guest':
      return;
    case 'setup': {
      if (cachedSession) {
        assertAuthenticated(cachedSession);

        return;
      }

      if (isBrowserOffline()) {
        throw redirect({ to: '/sign-in', replace: true });
      }

      return fetchConvexSessionProperties().then(assertAuthenticated);
    }
    case 'superAdmin':
      if (cachedSession) {
        assertSuperAdminAccess(cachedSession);

        return;
      }

      if (isBrowserOffline()) {
        throw redirect({ to: '/sign-in', replace: true });
      }

      return fetchConvexSessionProperties().then(assertSuperAdminAccess);
    case 'protected':
      return (async () => {
        let session = await getConvexRouteSession();

        if (!session.isAuthenticated && isSignInSubmitInProgressActive()) {
          const authSession = await waitForAuthenticatedConvexAuthSession();
          const activeOrganizationId =
            authSession.isAuthenticated && authSession.user
              ? await fetchConvexActiveOrganizationId()
              : undefined;

          session = toSessionProperties(authSession, activeOrganizationId);
        }

        assertAuthenticated(session);
        scheduleActiveOrganizationGuard(session);
      })();
  }
}

export function guardAuthRoute(routePath: Route): void | Promise<void> {
  const normalizedRoutePath = normalizePathname(routePath);

  if (normalizedRoutePath === '/sign-in') {
    if (isClientLogoutInProgress()) {
      return;
    }

    return guardSignInRoute();
  }

  if (isClientLogoutInProgress() || normalizedRoutePath === '/oauth-callback') {
    return;
  }

  return guardConvexRoute(normalizedRoutePath as Route);
}

export function guardProtectedAppRoute(): Promise<void> | void {
  if (isClientLogoutInProgress()) {
    return;
  }

  return guardConvexRoute('/');
}

export function guardSuperAdminRoute(routePath: Route): Promise<void> | void {
  if (isClientLogoutInProgress()) {
    return;
  }

  return guardConvexRoute(routePath);
}
