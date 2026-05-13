import { flushSync } from 'react-dom';
import { api as convexApi } from '@/lib/convex/api';
import {
  convexClient,
  queryClient,
  requireConvexClient
} from '@/lib/convex/client';
import { getRegisteredConvexSignOutAction } from '@/lib/convex/data/auth/hooks';
import { toCurrentUserRequestArgs } from '@/lib/convex/data/auth/queries';
import type {
  ConvexAuthSession,
  CurrentUserResponse,
  WaitForConvexAuthSessionOptions
} from '@/lib/convex/data/auth/types';
import { clearOfflineQueryCache } from '@/lib/offline/query-cache-persistence';
import { getRouterInstance, navigateTo } from '@/lib/routing/router';
import {
  SESSION_SYNC_MAX_ATTEMPTS,
  SESSION_SYNC_RETRY_DELAY_MS
} from '@/constants/core/auth-session';
import { useAuthStore } from '@/stores/auth';
import { clearPersistedActiveOrganization } from '@/utils/core/active-organization-storage';

const LEGACY_QUERY_CACHE_STORAGE_KEYS = [
  'dms-query-cache-v1',
  'dms-query-cache-v2'
] as const;
const OFFLINE_AUTH_SESSION_STORAGE_KEY = 'naab:offline-auth-session:v1';
const OFFLINE_AUTH_SESSION_VERSION = 2;
const OFFLINE_AUTH_SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;
const BETTER_AUTH_SESSION_COOKIE_NAMES = [
  'better-auth.session_data',
  '__Secure-better-auth.session_data',
  'better-auth.session_token',
  '__Secure-better-auth.session_token'
] as const;

let isClientLogoutState = false;
let signInEntryCleanupPromise: Promise<void> | null = null;
let cachedConvexAuthSessionSnapshot: ConvexAuthSession | null = null;
let isPerformingConvexAuthLogout = false;

interface PersistedConvexAuthSession {
  version: typeof OFFLINE_AUTH_SESSION_VERSION;
  savedAt: number;
  session: ConvexAuthSession;
}

function readLocalStorageValue(key: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorageValue(key: string, value: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(key, value);
  } catch {
    void 0;
  }
}

function removeLocalStorageValue(key: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(key);
  } catch {
    void 0;
  }
}

function isPersistedConvexAuthSession(
  value: unknown
): value is PersistedConvexAuthSession {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const record = value as Partial<PersistedConvexAuthSession>;
  const session = record.session;

  return (
    record.version === OFFLINE_AUTH_SESSION_VERSION &&
    typeof record.savedAt === 'number' &&
    !!session &&
    typeof session === 'object' &&
    typeof session.isAuthenticated === 'boolean'
  );
}

function readPersistedConvexAuthSession(): ConvexAuthSession | null {
  const raw = readLocalStorageValue(OFFLINE_AUTH_SESSION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isPersistedConvexAuthSession(parsed)) {
      removeLocalStorageValue(OFFLINE_AUTH_SESSION_STORAGE_KEY);

      return null;
    }

    if (Date.now() - parsed.savedAt > OFFLINE_AUTH_SESSION_MAX_AGE_MS) {
      removeLocalStorageValue(OFFLINE_AUTH_SESSION_STORAGE_KEY);

      return null;
    }

    return parsed.session;
  } catch {
    removeLocalStorageValue(OFFLINE_AUTH_SESSION_STORAGE_KEY);

    return null;
  }
}

function writePersistedConvexAuthSession(session: ConvexAuthSession): void {
  if (!session.isAuthenticated) {
    removeLocalStorageValue(OFFLINE_AUTH_SESSION_STORAGE_KEY);

    return;
  }

  const persisted: PersistedConvexAuthSession = {
    version: OFFLINE_AUTH_SESSION_VERSION,
    savedAt: Date.now(),
    session
  };

  writeLocalStorageValue(
    OFFLINE_AUTH_SESSION_STORAGE_KEY,
    JSON.stringify(persisted)
  );
}

function clearPersistedConvexAuthSession(): void {
  removeLocalStorageValue(OFFLINE_AUTH_SESSION_STORAGE_KEY);
}

export function setClientLogoutState(value: boolean): void {
  isClientLogoutState = value;
  useAuthStore.getState().setLoggingOut(value);
}

export function isClientLogoutInProgress(): boolean {
  return isClientLogoutState;
}

export async function clearPersistedQueryCache(): Promise<void> {
  await queryClient.cancelQueries();
  queryClient.clear();

  try {
    if (typeof window !== 'undefined') {
      for (const cacheKey of LEGACY_QUERY_CACHE_STORAGE_KEYS) {
        window.sessionStorage.removeItem(cacheKey);
        window.localStorage.removeItem(cacheKey);
      }
    }
  } catch {
    void 0;
  }

  await clearOfflineQueryCache();
}

export function clearBetterAuthCookieCache(): void {
  try {
    if (typeof document === 'undefined') return;
    for (const name of BETTER_AUTH_SESSION_COOKIE_NAMES) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${window.location.hostname}`;
      const domainParts = window.location.hostname.split('.');
      if (domainParts.length >= 2) {
        const rootDomain = `.${domainParts.slice(-2).join('.')}`;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${rootDomain}`;
      }
    }
  } catch {
    void 0;
  }
}

async function clearClientAuthState(): Promise<void> {
  await clearPersistedQueryCache();
  clearPersistedActiveOrganization();
  clearBetterAuthCookieCache();
}

export async function performSignInEntryCleanup(): Promise<void> {
  if (signInEntryCleanupPromise) {
    return signInEntryCleanupPromise;
  }

  signInEntryCleanupPromise = (async () => {
    await clearClientAuthState();
    setClientLogoutState(false);
  })();

  try {
    await signInEntryCleanupPromise;
  } finally {
    signInEntryCleanupPromise = null;
  }
}

async function getCurrentUser(): Promise<CurrentUserResponse> {
  return await requireConvexClient().query(
    convexApi.users.getCurrentUser,
    toCurrentUserRequestArgs()
  );
}

function waitForSessionRetry(
  retryDelayMs = SESSION_SYNC_RETRY_DELAY_MS
): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => {
      resolve();
    }, retryDelayMs);
  });
}

function buildConvexAuthSession(user: CurrentUserResponse): ConvexAuthSession {
  if (!user) {
    return {
      isAuthenticated: false,
      user: null
    };
  }

  return {
    isAuthenticated: true,
    user: {
      id: user._id,
      name: user.name ?? '',
      email: user.email ?? '',
      emailVerified: !!user.emailVerificationTime,
      isSuperAdmin: user.isSuperAdmin === true
    }
  };
}

function setCachedConvexAuthSessionSnapshot(session: ConvexAuthSession): void {
  cachedConvexAuthSessionSnapshot = session;
  writePersistedConvexAuthSession(session);
}

export function getCachedConvexAuthSession(): ConvexAuthSession | null {
  if (!cachedConvexAuthSessionSnapshot) {
    cachedConvexAuthSessionSnapshot = readPersistedConvexAuthSession();
  }

  return cachedConvexAuthSessionSnapshot;
}

export function setCachedConvexAuthSession(session: ConvexAuthSession): void {
  setCachedConvexAuthSessionSnapshot(session);
}

export async function fetchFreshConvexAuthSession(): Promise<ConvexAuthSession> {
  if (!convexClient) {
    const emptySession = buildConvexAuthSession(null);
    setCachedConvexAuthSession(emptySession);

    return emptySession;
  }

  const user = await getCurrentUser();
  const session = buildConvexAuthSession(user);
  setCachedConvexAuthSessionSnapshot(session);

  return session;
}

export async function waitForAuthenticatedConvexAuthSession(
  options: WaitForConvexAuthSessionOptions = {}
): Promise<ConvexAuthSession> {
  const maxAttempts = options.maxAttempts ?? SESSION_SYNC_MAX_ATTEMPTS;
  const retryDelayMs = options.retryDelayMs ?? SESSION_SYNC_RETRY_DELAY_MS;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const session = await fetchFreshConvexAuthSession();

    if (session.isAuthenticated) {
      return session;
    }

    if (attempt < maxAttempts - 1) {
      await waitForSessionRetry(retryDelayMs);
    }
  }

  const emptySession = buildConvexAuthSession(null);
  setCachedConvexAuthSessionSnapshot(emptySession);

  return emptySession;
}

export async function waitForConvexAuthSessionUser(
  userId: string,
  options: WaitForConvexAuthSessionOptions = {}
): Promise<ConvexAuthSession> {
  const maxAttempts = options.maxAttempts ?? SESSION_SYNC_MAX_ATTEMPTS;
  const retryDelayMs = options.retryDelayMs ?? SESSION_SYNC_RETRY_DELAY_MS;
  let lastSession = buildConvexAuthSession(null);

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const session = await fetchFreshConvexAuthSession();
    lastSession = session;

    if (session.isAuthenticated && session.user?.id === userId) {
      return session;
    }

    if (attempt < maxAttempts - 1) {
      await waitForSessionRetry(retryDelayMs);
    }
  }

  return lastSession;
}

export async function syncFreshConvexAuthSession(): Promise<ConvexAuthSession> {
  const session = await waitForAuthenticatedConvexAuthSession();
  setCachedConvexAuthSession(session);

  return session;
}

export async function syncFreshAuthSession(): Promise<void> {
  await syncFreshConvexAuthSession();
}

export function clearConvexAuthSession(): void {
  cachedConvexAuthSessionSnapshot = null;
  clearPersistedConvexAuthSession();
}

export function markConvexAuthSessionLoggedOut(): void {
  const loggedOutSession = buildConvexAuthSession(null);
  cachedConvexAuthSessionSnapshot = loggedOutSession;
  clearPersistedConvexAuthSession();
}

async function navigateConvexLogoutToSignIn(): Promise<void> {
  const router = getRouterInstance();

  if (router) {
    try {
      await router.navigate({
        to: '/sign-in',
        search: {
          oauth: undefined,
          error: undefined,
          error_description: undefined
        },
        replace: true
      });
    } catch {
      void 0;
    }

    return;
  }

  navigateTo('/sign-in', { replace: true });
}

export async function performConvexAuthLogout(): Promise<void> {
  if (isPerformingConvexAuthLogout) {
    return;
  }

  isPerformingConvexAuthLogout = true;
  flushSync(() => {
    setClientLogoutState(true);
  });

  let hasSeededLoggedOutState = false;
  let hasStartedSignInNavigation = false;

  try {
    markConvexAuthSessionLoggedOut();
    hasSeededLoggedOutState = true;
    await clearPersistedQueryCache();
    clearPersistedActiveOrganization();

    await navigateConvexLogoutToSignIn();
    hasStartedSignInNavigation = true;

    const signOut = getRegisteredConvexSignOutAction();
    if (signOut) {
      await signOut();
    }
  } catch (error) {
    if (!hasSeededLoggedOutState) {
      markConvexAuthSessionLoggedOut();
      await clearPersistedQueryCache();
      clearPersistedActiveOrganization();
    }

    if (!hasStartedSignInNavigation) {
      await navigateConvexLogoutToSignIn();
    }

    throw error;
  } finally {
    if (!hasSeededLoggedOutState) {
      markConvexAuthSessionLoggedOut();
      await clearPersistedQueryCache();
      clearPersistedActiveOrganization();
    }

    if (!hasStartedSignInNavigation) {
      await navigateConvexLogoutToSignIn();
    }

    window.setTimeout(() => {
      isPerformingConvexAuthLogout = false;
    }, 300);
  }
}
