import { PERSISTED_QUERY_CACHE_STORAGE_KEY } from '@/integrations/tanstack-query/persistence';
import { debugAuthFlow, serializeError } from '@/lib/auth-debug';
import { getRegisteredConvexSignOutAction } from '@/lib/convex/auth-actions-bridge';
import { navigateTo } from '@/lib/router';
import { useAuthStore } from '@/stores/auth';

const LEGACY_QUERY_CACHE_STORAGE_KEYS = [
  'dms-query-cache-v1',
  PERSISTED_QUERY_CACHE_STORAGE_KEY
] as const;
const SIGN_OUT_TIMEOUT_MS = 3000;
const BETTER_AUTH_SESSION_COOKIE_NAMES = [
  'better-auth.session_data',
  '__Secure-better-auth.session_data',
  'better-auth.session_token',
  '__Secure-better-auth.session_token'
] as const;

let queryClientRef: {
  cancelQueries: () => Promise<void>;
  clear: () => void;
} | null = null;

let setLoggingOutGlobalRef: ((value: boolean) => void) | null = null;
let isClientLogoutState = false;

export function registerQueryClient(client: {
  cancelQueries: () => Promise<void>;
  clear: () => void;
}): void {
  queryClientRef = client;
}

export function registerSetLoggingOutGlobal(
  fn: (value: boolean) => void
): void {
  setLoggingOutGlobalRef = fn;
}

export function setClientLogoutState(value: boolean): void {
  isClientLogoutState = value;
  useAuthStore.getState().setLoggingOut(value);
  if (setLoggingOutGlobalRef) {
    setLoggingOutGlobalRef(value);
  }
}

export function isClientLogoutInProgress(): boolean {
  return isClientLogoutState || isPerformingLogout;
}

export function clearPersistedQueryCache(): void {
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
}

async function clearClientAuthState(): Promise<void> {
  if (queryClientRef) {
    await queryClientRef.cancelQueries();
    queryClientRef.clear();
  }

  clearPersistedQueryCache();
  clearBetterAuthCookieCache();
}

async function signOutConvexAuth(): Promise<void> {
  debugAuthFlow('convex-auth:sign-out:start');

  try {
    let didTimeout = false;
    const signOut = getRegisteredConvexSignOutAction();

    await Promise.race([
      signOut?.() ?? Promise.resolve(),
      new Promise((resolve) =>
        setTimeout(() => {
          didTimeout = true;
          resolve(undefined);
        }, SIGN_OUT_TIMEOUT_MS)
      )
    ]);

    debugAuthFlow('convex-auth:sign-out:done', {
      didTimeout,
      hadRegisteredAction: Boolean(signOut)
    });
  } catch (error) {
    debugAuthFlow('convex-auth:sign-out:error', serializeError(error));
  }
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

let isPerformingLogout = false;
let signInEntryCleanupPromise: Promise<void> | null = null;

export async function performFullLogout(): Promise<void> {
  if (isPerformingLogout) return;
  isPerformingLogout = true;
  debugAuthFlow('auth-logout:start');

  try {
    setClientLogoutState(true);
    await clearClientAuthState();
    await signOutConvexAuth();

    debugAuthFlow('auth-logout:navigate-sign-in');
    navigateTo('/sign-in', { replace: true });
  } finally {
    debugAuthFlow('auth-logout:finish');
    setTimeout(() => {
      isPerformingLogout = false;
    }, 1000);
  }
}

export async function performSignInEntryCleanup(): Promise<void> {
  if (isPerformingLogout) {
    debugAuthFlow('sign-in-cleanup:skip-logout-in-flight');

    return;
  }

  if (signInEntryCleanupPromise) {
    debugAuthFlow('sign-in-cleanup:reuse-promise');

    return signInEntryCleanupPromise;
  }

  signInEntryCleanupPromise = (async () => {
    const startedAt = performance.now();
    debugAuthFlow('sign-in-cleanup:start');
    await clearClientAuthState();
    setClientLogoutState(false);
    debugAuthFlow('sign-in-cleanup:finish', {
      durationMs: Math.round(performance.now() - startedAt)
    });
  })();

  try {
    await signInEntryCleanupPromise;
  } finally {
    debugAuthFlow('sign-in-cleanup:clear-promise');
    signInEntryCleanupPromise = null;
  }
}
