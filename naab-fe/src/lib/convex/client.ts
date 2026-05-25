import { installWarmupCacheGuard } from '@/lib/convex/data/warmup/hydrate-cache';
import {
  isConvexQueryKey,
  replayRecentMutationResultsToMatchingConvexCache
} from '@/lib/convex/optimistics';
import {
  CONVEX_INACTIVE_SUBSCRIPTION_PRUNE_MS,
  GC_TIME
} from '@/lib/convex/query-timing';
import { resolveConvexDeploymentUrl } from '@/lib/convex/resolve-deployment-url';
import {
  getErrorCode,
  getErrorMessage,
  shouldSuppressErrorToast
} from '@/lib/errors';
import { ConvexQueryClient } from '@convex-dev/react-query';
import {
  type Query,
  QueryCache,
  QueryClient,
  keepPreviousData
} from '@tanstack/react-query';
import { ConvexHttpClient } from 'convex/browser';
import { ConvexReactClient } from 'convex/react';
import { toast } from 'sonner';

const CONVEX_AUTH_JWT_STORAGE_KEY = '__convexAuthJWT';
const CONVEX_AUTH_REFRESH_TOKEN_STORAGE_KEY = '__convexAuthRefreshToken';

export type QueryErrorDisplayMode = 'toast' | 'inline' | 'silent';

interface QueryMeta extends Record<string, unknown> {
  errorDisplay?: QueryErrorDisplayMode;
}

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: QueryMeta;
  }
}

const toastedQueryErrorSignatures = new Map<string, string>();

const deploymentUrl = resolveConvexDeploymentUrl(
  import.meta.env.VITE_CONVEX_URL
);

export const convexDeploymentUrl = deploymentUrl;
export const convexClient = convexDeploymentUrl
  ? new ConvexReactClient(convexDeploymentUrl)
  : null;

export interface ConvexAuthTokens {
  token: string;
  refreshToken: string;
}

interface ConvexAuthSignInResult {
  tokens?: ConvexAuthTokens | null;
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
    )) as ConvexAuthSignInResult;

    return response.tokens ?? null;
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

  return refreshStoredConvexAuthToken();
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

function handleQueryErrorToast(
  error: Error,
  query: Query<unknown, unknown, unknown, readonly unknown[]>
): void {
  const errorDisplay = query.meta?.errorDisplay ?? 'toast';
  if (errorDisplay !== 'toast') {
    return;
  }
  if (shouldSuppressErrorToast(getErrorCode(error))) {
    return;
  }
  const message = getErrorMessage(error);
  const previousSignature = toastedQueryErrorSignatures.get(query.queryHash);
  if (previousSignature === message) {
    return;
  }

  toastedQueryErrorSignatures.set(query.queryHash, message);
  toast.error(message);
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: handleQueryErrorToast
  }),
  defaultOptions: {
    queries: {
      gcTime: GC_TIME.DEFAULT,
      staleTime: Infinity,
      networkMode: 'offlineFirst',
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

queryClient.getQueryCache().subscribe((event) => {
  if (event.type === 'updated' && event.query.state.status === 'success') {
    toastedQueryErrorSignatures.delete(event.query.queryHash);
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

function isSubscribableConvexQueryKey(
  queryKey: readonly unknown[]
): queryKey is readonly ['convexQuery', unknown, unknown, ...unknown[]] {
  return queryKey[0] === 'convexQuery' && queryKey[2] !== 'skip';
}

function installInactiveConvexSubscriptionPruning(
  convexQueryClient: ConvexQueryClient,
  queryClient: QueryClient
): void {
  if (typeof window === 'undefined') {
    return;
  }

  const prunedSubscriptionHashes = new Set<string>();
  const pruneTimers = new Map<string, number>();

  const clearPruneTimer = (queryHash: string) => {
    const timer = pruneTimers.get(queryHash);
    if (timer === undefined) {
      return;
    }

    window.clearTimeout(timer);
    pruneTimers.delete(queryHash);
  };

  const createSubscription = (query: Query) => {
    if (!isSubscribableConvexQueryKey(query.queryKey)) {
      return;
    }

    clearPruneTimer(query.queryHash);

    const existing = convexQueryClient.subscriptions[query.queryHash];
    if (existing && !prunedSubscriptionHashes.has(query.queryHash)) {
      return;
    }

    const [, func, args] = query.queryKey;
    const watch = convexQueryClient.convexClient.watchQuery(
      func as never,
      args as never,
      {}
    );
    const unsubscribe = watch.onUpdate(() => {
      convexQueryClient.onUpdateQueryKeyHash(query.queryHash);
    });

    convexQueryClient.subscriptions[query.queryHash] = {
      queryKey: query.queryKey as never,
      watch,
      unsubscribe
    };
    prunedSubscriptionHashes.delete(query.queryHash);
  };

  const pruneSubscription = (query: Query) => {
    const subscription = convexQueryClient.subscriptions[query.queryHash];
    if (!subscription || prunedSubscriptionHashes.has(query.queryHash)) {
      return;
    }

    subscription.unsubscribe();
    prunedSubscriptionHashes.add(query.queryHash);
    convexQueryClient.subscriptions[query.queryHash] = {
      queryKey: subscription.queryKey,
      watch: {
        localQueryResult: () => queryClient.getQueryData(query.queryKey)
      } as never,
      unsubscribe: () => undefined
    };
  };

  const schedulePruneIfInactive = (query: Query) => {
    if (
      !isSubscribableConvexQueryKey(query.queryKey) ||
      query.getObserversCount() > 0 ||
      prunedSubscriptionHashes.has(query.queryHash) ||
      pruneTimers.has(query.queryHash)
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      pruneTimers.delete(query.queryHash);
      if (query.getObserversCount() === 0) {
        pruneSubscription(query);
      }
    }, CONVEX_INACTIVE_SUBSCRIPTION_PRUNE_MS);

    pruneTimers.set(query.queryHash, timer);
  };

  queryClient.getQueryCache().subscribe((event) => {
    if (!isSubscribableConvexQueryKey(event.query.queryKey)) {
      return;
    }

    switch (event.type) {
      case 'observerAdded':
        clearPruneTimer(event.query.queryHash);
        createSubscription(event.query);
        break;
      case 'added':
      case 'updated':
      case 'observerRemoved':
        schedulePruneIfInactive(event.query);
        break;
      case 'removed':
        clearPruneTimer(event.query.queryHash);
        prunedSubscriptionHashes.delete(event.query.queryHash);
        break;
    }
  });
}

if (convexQueryClient) {
  convexQueryClient.connect(queryClient);
  installWarmupCacheGuard(convexQueryClient);
  installInactiveConvexSubscriptionPruning(convexQueryClient, queryClient);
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
