import type { SessionProperties } from '@/@types/core/utils/route-guards';
import {
  fetchFreshConvexAuthSession,
  getCachedConvexAuthSession,
  isClientLogoutInProgress,
  performSignInEntryCleanup
} from '@/lib/convex/auth-session';
import { convexClient } from '@/lib/convex/client';
import { clinicFunctions } from '@/lib/convex/client-functions';
import { redirect } from '@tanstack/react-router';
import { type Route, getRouteType } from '@/constants/core/route-config';
import { resolveConvexSetupEntryPath } from '@/utils/core/convex-setup-entry';
import { hasWaitlistAdminBypass } from '@/utils/core/waitlist-admin-bypass';

export type { SessionProperties } from '@/@types/core/utils/route-guards';

type ConvexAuthSession = Awaited<
  ReturnType<typeof fetchFreshConvexAuthSession>
>;

const OFFLINE_ACTIVE_ORGANIZATION_STORAGE_KEY =
  'naab:offline-active-organization:v1';
const OFFLINE_ACTIVE_ORGANIZATION_VERSION = 1;
const OFFLINE_ACTIVE_ORGANIZATION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

interface PersistedActiveOrganization {
  version: typeof OFFLINE_ACTIVE_ORGANIZATION_VERSION;
  savedAt: number;
  userId: string | null;
  activeOrganizationId: string;
}

function readActiveOrganizationStorage(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage.getItem(OFFLINE_ACTIVE_ORGANIZATION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeActiveOrganizationStorage(value: PersistedActiveOrganization) {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(
      OFFLINE_ACTIVE_ORGANIZATION_STORAGE_KEY,
      JSON.stringify(value)
    );
  } catch {
    void 0;
  }
}

function clearActiveOrganizationStorage() {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(OFFLINE_ACTIVE_ORGANIZATION_STORAGE_KEY);
  } catch {
    void 0;
  }
}

function isPersistedActiveOrganization(
  value: unknown
): value is PersistedActiveOrganization {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const record = value as Partial<PersistedActiveOrganization>;

  return (
    record.version === OFFLINE_ACTIVE_ORGANIZATION_VERSION &&
    typeof record.savedAt === 'number' &&
    (typeof record.userId === 'string' || record.userId === null) &&
    typeof record.activeOrganizationId === 'string' &&
    record.activeOrganizationId.length > 0
  );
}

function readPersistedActiveOrganizationId(
  userId?: string
): string | undefined {
  const raw = readActiveOrganizationStorage();
  if (!raw) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isPersistedActiveOrganization(parsed)) {
      clearActiveOrganizationStorage();

      return undefined;
    }

    if (Date.now() - parsed.savedAt > OFFLINE_ACTIVE_ORGANIZATION_MAX_AGE_MS) {
      clearActiveOrganizationStorage();

      return undefined;
    }

    if (userId && parsed.userId && parsed.userId !== userId) {
      return undefined;
    }

    return parsed.activeOrganizationId;
  } catch {
    clearActiveOrganizationStorage();

    return undefined;
  }
}

function writePersistedActiveOrganizationId(
  activeOrganizationId: string,
  userId?: string
) {
  writeActiveOrganizationStorage({
    version: OFFLINE_ACTIVE_ORGANIZATION_VERSION,
    savedAt: Date.now(),
    userId: userId ?? null,
    activeOrganizationId
  });
}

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
    session.user
      ? readPersistedActiveOrganizationId(session.user.id)
      : undefined
  );
}

async function fetchConvexActiveOrganizationId(
  userId?: string
): Promise<string | undefined> {
  if (!convexClient) {
    return readPersistedActiveOrganizationId(userId);
  }

  try {
    const activeClinic = await clinicFunctions.getActiveClinicSelection();
    const activeOrganizationId = activeClinic
      ? String(activeClinic.id)
      : undefined;

    if (activeOrganizationId) {
      writePersistedActiveOrganizationId(activeOrganizationId, userId);
    } else {
      clearActiveOrganizationStorage();
    }

    return activeOrganizationId;
  } catch {
    return readPersistedActiveOrganizationId(userId);
  }
}

async function fetchConvexSessionProperties(): Promise<SessionProperties> {
  const session = await fetchFreshConvexAuthSession();
  const activeOrganizationId =
    session.isAuthenticated && session.user
      ? await fetchConvexActiveOrganizationId(session.user.id)
      : undefined;

  return toSessionProperties(session, activeOrganizationId);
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
        (await fetchConvexActiveOrganizationId(cachedSession.user?.id))
    };
  }

  return cachedSession;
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

async function guardSignInRoute(): Promise<void> {
  const cachedSession = getConvexSessionPropertiesFromCache();
  const session = cachedSession?.isAuthenticated
    ? cachedSession
    : await fetchConvexSessionProperties();

  if (session.isAuthenticated) {
    if (session.isEmailVerified) {
      await redirectToConvexSetupEntry();
    }

    return;
  }

  await performSignInEntryCleanup();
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

      return fetchConvexSessionProperties().then(redirectAuthenticatedGuest);
    }
    case 'setup': {
      if (cachedSession) {
        assertAuthenticated(cachedSession);

        return;
      }

      return fetchConvexSessionProperties().then(assertAuthenticated);
    }
    case 'superAdmin':
      return fetchConvexSessionProperties().then(assertSuperAdminAccess);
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

export function guardWaitlistRoute(): void {
  if (hasWaitlistAdminBypass()) {
    throw redirect({ to: '/', replace: true });
  }
}

export function guardAuthRoute(routePath: Route): void | Promise<void> {
  if (routePath === '/sign-in') {
    if (isClientLogoutInProgress()) {
      return;
    }

    return guardSignInRoute();
  }

  if (isClientLogoutInProgress() || routePath === '/oauth-callback') {
    return;
  }

  return guardConvexRoute(routePath);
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
