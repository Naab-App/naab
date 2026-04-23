import type { SessionProperties } from '@/@types/core/utils/route-guards';
import { i18n } from '@/integrations/i18n/config';
import type { SessionResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import {
  fetchFreshConvexAuthSession,
  getCachedConvexAuthSession
} from '@/lib/convex/auth-session';
import { convexClient } from '@/lib/convex/client';
import {
  isClientLogoutInProgress,
  performSignInEntryCleanup
} from '@/lib/logout';
import { redirect } from '@tanstack/react-router';
import { toast } from 'sonner';
import { type Route, getRouteType } from '@/constants/core/route-config';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';
import { hasWaitlistAdminBypass } from '@/utils/core/waitlist-admin-bypass';

export type { SessionProperties } from '@/@types/core/utils/route-guards';

function toSessionUser(
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
  } | null
): NonNullable<SessionResponse['data']>['user'] | undefined {
  if (!user) {
    return undefined;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified
  } as NonNullable<SessionResponse['data']>['user'];
}

function getConvexSessionPropertiesFromCache(): SessionProperties | null {
  const session = getCachedConvexAuthSession();
  if (!session) {
    return null;
  }

  return {
    user: toSessionUser(session.user),
    isAuthenticated: session.isAuthenticated,
    isEmailVerified: Boolean(session.user?.emailVerified),
    activeOrganizationId: undefined
  };
}

async function fetchConvexActiveOrganizationId(): Promise<string | undefined> {
  if (!convexClient) {
    return undefined;
  }

  try {
    const activeClinic = await convexClient.query(
      convexApi.clinics.getActive,
      {}
    );

    return activeClinic ? String(activeClinic.id) : undefined;
  } catch {
    return undefined;
  }
}

async function fetchConvexSessionProperties(): Promise<SessionProperties> {
  const session = await fetchFreshConvexAuthSession();
  const activeOrganizationId =
    session.isAuthenticated && session.user
      ? await fetchConvexActiveOrganizationId()
      : undefined;

  return {
    user: toSessionUser(session.user),
    isAuthenticated: session.isAuthenticated,
    isEmailVerified: Boolean(session.user?.emailVerified),
    activeOrganizationId
  };
}

async function getConvexRouteSession(): Promise<SessionProperties> {
  const cachedSession = getConvexSessionPropertiesFromCache();

  if (!cachedSession) {
    return await fetchConvexSessionProperties();
  }

  if (cachedSession.isAuthenticated) {
    return {
      ...cachedSession,
      activeOrganizationId:
        cachedSession.activeOrganizationId ??
        (await fetchConvexActiveOrganizationId())
    };
  }

  return cachedSession;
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
    toast.error(i18n.t('admin.replays.accessDenied'));
    throw redirect({ to: '/', replace: true });
  }
}

async function redirectToConvexSetupEntry(): Promise<never> {
  const target = await resolveConvexSetupEntryPath();

  throw redirect({ to: target, replace: true });
}

async function redirectAuthenticatedGuest(
  session: SessionProperties
): Promise<void> {
  if (session.isAuthenticated && session.isEmailVerified) {
    await redirectToConvexSetupEntry();
  }
}

function guardConvexRoute(routePath: Route): void | Promise<void> {
  const routeType = getRouteType(routePath);
  const cachedSession = getConvexSessionPropertiesFromCache();

  switch (routeType) {
    case 'public':
      return;
    case 'guest': {
      if (cachedSession) {
        return redirectAuthenticatedGuest(cachedSession);
      }

      return (async () => {
        await redirectAuthenticatedGuest(await fetchConvexSessionProperties());
      })();
    }
    case 'setup': {
      if (cachedSession) {
        assertAuthenticated(cachedSession);

        return;
      }

      return (async () => {
        assertAuthenticated(await fetchConvexSessionProperties());
      })();
    }
    case 'superAdmin':
      return (async () => {
        assertSuperAdminAccess(await getConvexRouteSession());
      })();
    case 'protected':
      return (async () => {
        const session = await getConvexRouteSession();
        assertAuthenticated(session);

        if (!session.activeOrganizationId) {
          await redirectToConvexSetupEntry();
        }
      })();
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

  if (isClientLogoutInProgress() || routePath === '/oauth-callback') {
    return;
  }

  return guardConvexRoute(routePath);
}
