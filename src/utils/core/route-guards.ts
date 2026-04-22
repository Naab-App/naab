import { api } from '@/lib/app-data';
import type { SessionResponse } from '@/lib/domain-types/auth';
import { i18n } from '@/integrations/i18n/config';
import { getGlobalQueryClient } from '@/lib/react-query-compat';
import {
  fetchFreshConvexAuthSession,
  getCachedConvexAuthSession
} from '@/lib/convex/auth-session';
import {
  isClientLogoutInProgress,
  performSignInEntryCleanup
} from '@/lib/logout';
import { redirect } from '@tanstack/react-router';
import { toast } from 'sonner';
import { type Route, getRouteType } from '@/constants/core/route-config';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';
import { shouldUseLegacyBackendForPathname } from '@/utils/core/legacy-backend-route-scope';
import { hasWaitlistAdminBypass } from '@/utils/core/waitlist-admin-bypass';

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
    isAuthenticated: Boolean(sessionUser),
    isEmailVerified: Boolean(sessionUser?.emailVerified),
    activeOrganizationId:
      sessionData?.session?.activeOrganizationId ?? undefined
  };
}

function getConvexSessionPropertiesFromCache(): SessionProperties | null {
  const session = getCachedConvexAuthSession();
  if (!session) {
    return null;
  }

  const user = session.user;

  return {
    user: user
      ? ({
          id: user.id,
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified
        } as NonNullable<SessionResponse['data']>['user'])
      : undefined,
    isAuthenticated: session.isAuthenticated,
    isEmailVerified: Boolean(user?.emailVerified),
    activeOrganizationId: undefined
  };
}

async function fetchLegacySessionProperties(): Promise<SessionProperties> {
  try {
    const queryClient = getGlobalQueryClient();
    const sessionResponse = await queryClient.fetchQuery({
      ...api.auth.queryOptions.session(),
      queryFn: api.auth.functions.getFreshSession,
      staleTime: 0,
      retry: false
    });

    return getSessionPropertiesFromResponse(sessionResponse);
  } catch {
    return getSessionPropertiesFromResponse(undefined);
  }
}

async function fetchConvexSessionProperties(): Promise<SessionProperties> {
  const session = await fetchFreshConvexAuthSession();
  const user = session.user;

  return {
    user: user
      ? ({
          id: user.id,
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified
        } as NonNullable<SessionResponse['data']>['user'])
      : undefined,
    isAuthenticated: session.isAuthenticated,
    isEmailVerified: Boolean(user?.emailVerified),
    activeOrganizationId: undefined
  };
}

function getCachedLegacySessionProperties(): SessionProperties | null {
  const queryClient = getGlobalQueryClient();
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

function readIsSuperAdmin(user: SessionProperties['user']): boolean {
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

async function redirectToConvexSetupEntry(): Promise<never> {
  const target = await resolveConvexSetupEntryPath();

  throw redirect({ to: target, replace: true });
}

async function redirectFromConvexSession(
  session: SessionProperties
): Promise<never> {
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

  return redirectToConvexSetupEntry();
}

function guardConvexOnlyRoute(routePath: Route): void | Promise<void> {
  const routeType = getRouteType(routePath);
  const cachedSession = getConvexSessionPropertiesFromCache();

  switch (routeType) {
    case 'public':
      return;
    case 'guest': {
      if (cachedSession?.isAuthenticated && cachedSession.isEmailVerified) {
        return redirectToConvexSetupEntry();
      }

      if (cachedSession) {
        return;
      }

      return (async () => {
        const session = await fetchConvexSessionProperties();
        if (session.isAuthenticated && session.isEmailVerified) {
          await redirectToConvexSetupEntry();
        }
      })();
    }
    case 'setup': {
      if (cachedSession) {
        if (!cachedSession.isAuthenticated) {
          throw redirect({ to: '/sign-in', replace: true });
        }

        if (!cachedSession.isEmailVerified) {
          throw redirect({
            to: '/verify-email',
            search: getVerifyEmailSearch(cachedSession),
            replace: true
          });
        }

        return;
      }

      return (async () => {
        const session = await fetchConvexSessionProperties();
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
      })();
    }
    case 'superAdmin':
    case 'protected':
      break;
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
    const convexSession = getConvexSessionPropertiesFromCache();
    const isLoggingOut = isClientLogoutInProgress();
    if (isLoggingOut) {
      return;
    }

    if (convexSession?.isAuthenticated) {
      if (convexSession.isEmailVerified) {
        return redirectToConvexSetupEntry();
      }

      return;
    }

    return (async () => {
      const freshConvexSession = await fetchConvexSessionProperties();

      if (freshConvexSession.isAuthenticated) {
        if (freshConvexSession.isEmailVerified) {
          await redirectToConvexSetupEntry();
        }

        return;
      }

      await performSignInEntryCleanup();
    })();
  }

  if (isClientLogoutInProgress()) {
    return;
  }

  if (routePath === '/oauth-callback') {
    return;
  }

  if (!shouldUseLegacyBackendForPathname(routePath)) {
    return guardConvexOnlyRoute(routePath);
  }

  const routeType = getRouteType(routePath);
  const cachedSession = getCachedLegacySessionProperties();

  switch (routeType) {
    case 'public':
      return;
    case 'guest': {
      if (cachedSession?.isAuthenticated && cachedSession.isEmailVerified) {
        const target = cachedSession.activeOrganizationId
          ? '/dashboard'
          : '/select-clinic';
        throw redirect({ to: target, replace: true });
      }

      if (cachedSession) {
        return;
      }

      return (async () => {
        const session = await fetchLegacySessionProperties();
        if (session.isAuthenticated && session.isEmailVerified) {
          const target = session.activeOrganizationId
            ? '/dashboard'
            : '/select-clinic';
          throw redirect({ to: target, replace: true });
        }
      })();
    }
    case 'setup':
      return;
    case 'superAdmin': {
      if (cachedSession?.isAuthenticated) {
        assertSuperAdminAccess(cachedSession);

        return;
      }

      if (cachedSession && !cachedSession.isAuthenticated) {
        const convexSession = getConvexSessionPropertiesFromCache();
        if (convexSession?.isAuthenticated) {
          return redirectFromConvexSession(convexSession);
        }
      }

      return (async () => {
        const session = await fetchLegacySessionProperties();
        if (!session.isAuthenticated) {
          const convexSession = await fetchConvexSessionProperties();
          await redirectFromConvexSession(convexSession);
        }

        assertSuperAdminAccess(session);
      })();
    }
    case 'protected': {
      if (cachedSession?.isAuthenticated) {
        if (!cachedSession.isEmailVerified) {
          throw redirect({
            to: '/verify-email',
            search: getVerifyEmailSearch(cachedSession),
            replace: true
          });
        }

        if (!cachedSession.activeOrganizationId) {
          throw redirect({ to: '/select-clinic', replace: true });
        }

        return;
      }

      if (cachedSession && !cachedSession.isAuthenticated) {
        const convexSession = getConvexSessionPropertiesFromCache();
        if (convexSession?.isAuthenticated) {
          return redirectFromConvexSession(convexSession);
        }
      }

      return (async () => {
        const session = await fetchLegacySessionProperties();
        if (!session.isAuthenticated) {
          const convexSession = await fetchConvexSessionProperties();
          await redirectFromConvexSession(convexSession);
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
      })();
    }
  }
}
