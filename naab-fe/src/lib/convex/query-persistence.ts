import { convexDeploymentUrl, queryClient } from '@/lib/convex/client';
import { isRefreshableConvexQueryKey } from '@/lib/convex/query-keys';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import {
  type PersistQueryClientProviderProps,
  removeOldestQuery
} from '@tanstack/react-query-persist-client';
import { createStore, del, get, set } from 'idb-keyval';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const QUERY_CACHE_SCHEMA_VERSION = 1;
const QUERY_CACHE_MAX_AGE = Infinity;
const QUERY_CACHE_THROTTLE_TIME_MS = 1000;

function toCacheScope(value: string | null): string {
  const sanitized = (value ?? 'unconfigured').replace(/[^a-zA-Z0-9]/g, '');

  return sanitized.length > 0 ? sanitized : 'unconfigured';
}

const cacheScope = toCacheScope(convexDeploymentUrl);
const queryCacheStore =
  typeof window !== 'undefined' && 'indexedDB' in window
    ? createStore('naab-query-cache', 'tanstack-query')
    : null;

const indexedDbStorage = queryCacheStore
  ? {
      getItem: async (key: string): Promise<string | null> => {
        if (isQueryPersistenceDisabled()) {
          await del(key, queryCacheStore);

          return null;
        }

        return (await get<string>(key, queryCacheStore)) ?? null;
      },
      setItem: async (key: string, value: string): Promise<void> => {
        if (isQueryPersistenceDisabled()) {
          await del(key, queryCacheStore);

          return;
        }

        await set(key, value, queryCacheStore);
      },
      removeItem: async (key: string): Promise<void> => {
        await del(key, queryCacheStore);
      }
    }
  : undefined;

function isQueryPersistenceDisabled(): boolean {
  return useUserPreferencesStore.getState().appearance.queryPersistenceDisabled;
}

export const queryCachePersister = createAsyncStoragePersister({
  storage: indexedDbStorage,
  key: `naab:tanstack-query:${cacheScope}:v${QUERY_CACHE_SCHEMA_VERSION}`,
  throttleTime: QUERY_CACHE_THROTTLE_TIME_MS,
  retry: removeOldestQuery
});

export const queryPersistenceOptions = {
  persister: queryCachePersister,
  maxAge: QUERY_CACHE_MAX_AGE,
  buster: `naab-query-cache:${cacheScope}:v${QUERY_CACHE_SCHEMA_VERSION}`
} satisfies PersistQueryClientProviderProps['persistOptions'];

export async function clearPersistedQueryCache(): Promise<void> {
  await queryClient.cancelQueries();
  queryClient.clear();

  try {
    await queryCachePersister.removeClient();
  } catch {
    void 0;
  }
}

export async function resumePersistedQueryMutations(): Promise<void> {
  await queryClient.resumePausedMutations();
  await queryClient.invalidateQueries({
    predicate: (query) => isRefreshableConvexQueryKey(query.queryKey),
    refetchType: 'none'
  });
}
