import {
  isConvexQueryKey,
  replayRecentMutationResultsToMatchingConvexCache
} from '@/lib/convex/cache-updates';
import { GC_TIME } from '@/lib/convex/query-timing';
import { resolveConvexDeploymentUrl } from '@/lib/convex/resolve-deployment-url';
import { ConvexQueryClient } from '@convex-dev/react-query';
import { QueryClient, keepPreviousData } from '@tanstack/react-query';
import { ConvexHttpClient } from 'convex/browser';
import { ConvexReactClient } from 'convex/react';

const CONVEX_AUTH_JWT_STORAGE_KEY = '__convexAuthJWT';
const CONVEX_AUTH_REFRESH_TOKEN_STORAGE_KEY = '__convexAuthRefreshToken';

const deploymentUrl = resolveConvexDeploymentUrl(
  import.meta.env.VITE_CONVEX_URL
);

export const convexDeploymentUrl =
  deploymentUrl && deploymentUrl.length > 0 ? deploymentUrl : null;
export const convexClient = convexDeploymentUrl
  ? new ConvexReactClient(convexDeploymentUrl)
  : null;

export interface ConvexAuthTokens {
  token: string;
  refreshToken: string;
}

function getConvexAuthStorageKey(key: string): string | null {
  if (!convexDeploymentUrl) {
    return null;
  }

  const escapedNamespace = convexDeploymentUrl.replace(/[^a-zA-Z0-9]/g, '');

  return `${key}_${escapedNamespace}`;
}

function readConvexAuthStorageValue(key: string): string | null {
  const storageKey = getConvexAuthStorageKey(key);
  if (!storageKey || typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

function writeConvexAuthStorageValue(key: string, value: string): void {
  const storageKey = getConvexAuthStorageKey(key);
  if (!storageKey || typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(storageKey, value);
  } catch {
    void 0;
  }
}

function removeConvexAuthStorageValue(key: string): void {
  const storageKey = getConvexAuthStorageKey(key);
  if (!storageKey || typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    void 0;
  }
}

export function readStoredConvexAuthTokens(): ConvexAuthTokens | null {
  const token = readConvexAuthStorageValue(CONVEX_AUTH_JWT_STORAGE_KEY);
  const refreshToken = readConvexAuthStorageValue(
    CONVEX_AUTH_REFRESH_TOKEN_STORAGE_KEY
  );
  if (!token || !refreshToken) {
    return null;
  }

  return { token, refreshToken };
}

export function writeStoredConvexAuthTokens(tokens: ConvexAuthTokens): void {
  writeConvexAuthStorageValue(CONVEX_AUTH_JWT_STORAGE_KEY, tokens.token);
  writeConvexAuthStorageValue(
    CONVEX_AUTH_REFRESH_TOKEN_STORAGE_KEY,
    tokens.refreshToken
  );
}

export function clearStoredConvexAuthTokens(): void {
  removeConvexAuthStorageValue(CONVEX_AUTH_JWT_STORAGE_KEY);
  removeConvexAuthStorageValue(CONVEX_AUTH_REFRESH_TOKEN_STORAGE_KEY);
}

export async function refreshConvexAuthTokens(
  refreshToken: string
): Promise<ConvexAuthTokens | null> {
  if (!convexDeploymentUrl) {
    return null;
  }

  try {
    const response = (await new ConvexHttpClient(convexDeploymentUrl).action(
      'auth:signIn' as never,
      { refreshToken } as never
    )) as { tokens?: { token: string; refreshToken: string } | null };
    const tokens = response.tokens;

    if (!tokens) {
      return null;
    }

    return tokens;
  } catch {
    return null;
  }
}

async function refreshStoredConvexAuthToken(): Promise<string | null> {
  const refreshToken = readConvexAuthStorageValue(
    CONVEX_AUTH_REFRESH_TOKEN_STORAGE_KEY
  );
  if (!refreshToken) {
    return null;
  }

  const tokens = await refreshConvexAuthTokens(refreshToken);
  if (!tokens) {
    clearStoredConvexAuthTokens();

    return null;
  }

  writeStoredConvexAuthTokens(tokens);

  return tokens.token;
}

async function fetchStoredConvexAuthToken(args: {
  forceRefreshToken: boolean;
}): Promise<string | null> {
  if (!args.forceRefreshToken) {
    const token = readConvexAuthStorageValue(CONVEX_AUTH_JWT_STORAGE_KEY);
    if (token) {
      return token;
    }
  }

  return await refreshStoredConvexAuthToken();
}

if (convexClient && typeof window !== 'undefined') {
  convexClient.setAuth(fetchStoredConvexAuthToken);
}

export function refreshConvexClientAuthFromStoredTokens(): void {
  if (!convexClient || typeof window === 'undefined') {
    return;
  }

  convexClient.setAuth(fetchStoredConvexAuthToken);
}

export function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export const convexQueryClient = convexClient
  ? new ConvexQueryClient(convexClient)
  : null;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: GC_TIME.DEFAULT,
      staleTime: Infinity,
      placeholderData: keepPreviousData,
      ...(convexQueryClient
        ? {
            queryKeyHashFn: convexQueryClient.hashFn(),
            queryFn: convexQueryClient.queryFn()
          }
        : {})
    }
  }
});

let isReplayingRecentMutationResults = false;
let isRecentMutationReplayScheduled = false;

function replayRecentMutationResults(): void {
  if (isReplayingRecentMutationResults) {
    return;
  }

  isReplayingRecentMutationResults = true;
  try {
    replayRecentMutationResultsToMatchingConvexCache(queryClient);
  } finally {
    isReplayingRecentMutationResults = false;
  }
}

function scheduleRecentMutationReplay(): void {
  if (isRecentMutationReplayScheduled) {
    return;
  }

  isRecentMutationReplayScheduled = true;
  queueMicrotask(() => {
    isRecentMutationReplayScheduled = false;
    replayRecentMutationResults();
  });
}

if (convexQueryClient) {
  convexQueryClient.connect(queryClient);
  queryClient.getQueryCache().subscribe((event) => {
    if (isReplayingRecentMutationResults || event.type !== 'updated') {
      return;
    }
    if (!isConvexQueryKey(event.query.queryKey)) {
      return;
    }

    scheduleRecentMutationReplay();
  });
}
