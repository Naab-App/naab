import { flushSync } from 'react-dom';
import type { SessionResponse } from '@/lib/domain-types/auth';
import { api as convexApi } from '@/lib/convex/api';
import { getRegisteredConvexSignOutAction } from '@/lib/convex/auth-actions-bridge';
import { convexClient } from '@/lib/convex/client';
import { clearPersistedQueryCache, setClientLogoutState } from '@/lib/logout';
import { getRouterInstance, navigateTo } from '@/lib/router';
import type { QueryClient } from '@/lib/react-query-compat';

const SESSION_SYNC_MAX_ATTEMPTS = 10;
const SESSION_SYNC_RETRY_DELAY_MS = 200;
const LEGACY_AUTH_SESSION_QUERY_KEY = ['auth', 'session'] as const;

export const CONVEX_AUTH_SESSION_QUERY_KEY = [
  'convex-auth',
  'session'
] as const;

export interface ConvexAuthSessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

export interface ConvexAuthSession {
  isAuthenticated: boolean;
  user: ConvexAuthSessionUser | null;
}

export interface WaitForConvexAuthSessionOptions {
  maxAttempts?: number;
  retryDelayMs?: number;
}

type ConvexCurrentUser = {
  _id: string;
  name?: string;
  email?: string;
  emailVerificationTime?: number;
} | null;

let cachedConvexAuthSessionSnapshot: ConvexAuthSession | null = null;

function waitForSessionRetry(
  retryDelayMs = SESSION_SYNC_RETRY_DELAY_MS
): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => {
      resolve();
    }, retryDelayMs);
  });
}

function buildConvexAuthSession(user: ConvexCurrentUser): ConvexAuthSession {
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
      emailVerified: Boolean(user.emailVerificationTime)
    }
  };
}

export function toLegacySessionResponse(
  session: ConvexAuthSession,
  activeOrganizationId: string | null = null
): SessionResponse {
  if (!session.user) {
    return {
      data: null,
      error: null
    } as SessionResponse;
  }

  return {
    data: {
      session: {
        activeOrganizationId
      },
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        emailVerified: session.user.emailVerified
      }
    },
    error: null
  } as SessionResponse;
}

export function convexAuthSessionQueryOptions() {
  return {
    queryKey: CONVEX_AUTH_SESSION_QUERY_KEY,
    queryFn: fetchFreshConvexAuthSession,
    staleTime: 0,
    retry: false
  } as const;
}

function setCachedConvexAuthSessionSnapshot(session: ConvexAuthSession): void {
  cachedConvexAuthSessionSnapshot = session;
}

export function getCachedConvexAuthSessionSnapshot(): ConvexAuthSession | null {
  return cachedConvexAuthSessionSnapshot;
}

export function getCachedConvexAuthSession(
  queryClient?: QueryClient
): ConvexAuthSession | null {
  if (!queryClient) {
    return getCachedConvexAuthSessionSnapshot();
  }

  return (
    queryClient.getQueryData<ConvexAuthSession>(
      CONVEX_AUTH_SESSION_QUERY_KEY
    ) ?? getCachedConvexAuthSessionSnapshot()
  );
}

export function setCachedConvexAuthSession(
  queryClient: QueryClient | undefined,
  session: ConvexAuthSession
): void {
  setCachedConvexAuthSessionSnapshot(session);

  if (!queryClient) {
    return;
  }

  queryClient.setQueryData(CONVEX_AUTH_SESSION_QUERY_KEY, session);
}

export async function fetchFreshConvexAuthSession(): Promise<ConvexAuthSession> {
  if (!convexClient) {
    const emptySession = buildConvexAuthSession(null);
    setCachedConvexAuthSessionSnapshot(emptySession);

    return emptySession;
  }

  const user = await convexClient.query(convexApi.users.getCurrentUser, {});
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

export async function syncFreshConvexAuthSession(
  queryClient: QueryClient
): Promise<ConvexAuthSession> {
  await queryClient.cancelQueries({
    queryKey: CONVEX_AUTH_SESSION_QUERY_KEY
  });
  queryClient.removeQueries({
    queryKey: CONVEX_AUTH_SESSION_QUERY_KEY
  });
  queryClient.removeQueries({
    queryKey: LEGACY_AUTH_SESSION_QUERY_KEY
  });

  const session = await waitForAuthenticatedConvexAuthSession();
  setCachedConvexAuthSession(queryClient, session);

  return session;
}

export function clearConvexAuthSession(queryClient?: QueryClient): void {
  cachedConvexAuthSessionSnapshot = null;

  if (!queryClient) {
    return;
  }

  queryClient.removeQueries({
    queryKey: CONVEX_AUTH_SESSION_QUERY_KEY
  });
  queryClient.removeQueries({
    queryKey: LEGACY_AUTH_SESSION_QUERY_KEY
  });
}

export function markConvexAuthSessionLoggedOut(
  queryClient?: QueryClient
): void {
  const loggedOutSession = buildConvexAuthSession(null);
  setCachedConvexAuthSessionSnapshot(loggedOutSession);

  if (!queryClient) {
    return;
  }

  queryClient.setQueryData(CONVEX_AUTH_SESSION_QUERY_KEY, loggedOutSession);
  queryClient.removeQueries({
    queryKey: LEGACY_AUTH_SESSION_QUERY_KEY
  });
}

let isPerformingConvexAuthLogout = false;

async function navigateConvexLogoutToSignIn(): Promise<void> {
  const router = getRouterInstance();

  if (router) {
    try {
      await router.navigate({ to: '/sign-in', replace: true });
    } catch {
      void 0;
    }

    return;
  }

  navigateTo('/sign-in', { replace: true });
}

/**
 * Seed an explicit signed-out snapshot before routing so the root `beforeLoad`
 * guard does not bounce the user back onto the setup surface while Convex auth
 * finishes propagating the sign-out.
 */
export async function performConvexAuthLogout(
  queryClient?: QueryClient
): Promise<void> {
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
    if (queryClient) {
      await queryClient.cancelQueries();
      queryClient.clear();
    }

    markConvexAuthSessionLoggedOut(queryClient);
    hasSeededLoggedOutState = true;
    clearPersistedQueryCache();

    await navigateConvexLogoutToSignIn();
    hasStartedSignInNavigation = true;

    const signOut = getRegisteredConvexSignOutAction();
    if (signOut) {
      await signOut();
    }
  } catch (error) {
    if (!hasSeededLoggedOutState) {
      markConvexAuthSessionLoggedOut(queryClient);
      clearPersistedQueryCache();
    }

    if (!hasStartedSignInNavigation) {
      await navigateConvexLogoutToSignIn();
    }

    throw error;
  } finally {
    if (!hasSeededLoggedOutState) {
      markConvexAuthSessionLoggedOut(queryClient);
      clearPersistedQueryCache();
    }

    if (!hasStartedSignInNavigation) {
      await navigateConvexLogoutToSignIn();
    }

    window.setTimeout(() => {
      isPerformingConvexAuthLogout = false;
    }, 300);
  }
}
