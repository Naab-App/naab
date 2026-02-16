import { type ReactNode, useEffect } from 'react';
import { GC_TIME, STALE_TIME } from '@/api/common/constants';
import { registerQueryClient } from '@/lib/logout';
import {
  type DehydratedState,
  type Query,
  QueryClient,
  QueryClientProvider,
  dehydrate,
  hydrate
} from '@tanstack/react-query';

const QUERY_CACHE_STORAGE_KEY = 'dms-query-cache-v1';
const QUERY_CACHE_TTL_MS = GC_TIME.LONG;
const QUERY_CACHE_PERSIST_DEBOUNCE_MS = 1000;

const PERSISTED_QUERY_ROOTS = new Set([
  'account-deletion',
  'allergies',
  'auth',
  'branches',
  'clinics',
  'dashboard',
  'dentists',
  'expenses',
  'exports',
  'health',
  'invoices',
  'notifications',
  'patient-attachments',
  'patients',
  'permissions',
  'stock',
  'subscriptions',
  'treasury',
  'treatments',
  'user-preferences',
  'users',
  'visits'
]);

interface PersistedQueryCachePayload {
  persistedAt: number;
  dehydratedState: DehydratedState;
}

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;

  if (error && typeof error === 'object' && 'status' in error) {
    const status = (error as { status: number }).status;
    if (status === 429) return true;
    if (status >= 400 && status < 500) return false;
  }

  if (error && typeof error === 'object' && 'isNetworkError' in error) {
    return true;
  }

  return true;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',
      retry: shouldRetryQuery,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000)
    },
    mutations: {
      retry: 0
    }
  }
});

registerQueryClient(queryClient);

let hasRestoredPersistedQueryCache = false;
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function getQueryCacheStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.sessionStorage;
}

function getQueryRoot(query: Query): string | null {
  const firstKeyPart = query.queryKey[0];

  return typeof firstKeyPart === 'string' ? firstKeyPart : null;
}

function shouldPersistQuery(query: Query): boolean {
  if (query.state.status !== 'success') {
    return false;
  }
  const root = getQueryRoot(query);
  if (!root) {
    return false;
  }

  return PERSISTED_QUERY_ROOTS.has(root);
}

function saveQueryCacheSnapshot(): void {
  const storage = getQueryCacheStorage();
  if (!storage) {
    return;
  }

  try {
    const dehydratedState = dehydrate(queryClient, {
      shouldDehydrateQuery: shouldPersistQuery
    });
    const payload: PersistedQueryCachePayload = {
      persistedAt: Date.now(),
      dehydratedState
    };
    storage.setItem(QUERY_CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    try {
      storage.removeItem(QUERY_CACHE_STORAGE_KEY);
    } catch {
      void 0;
    }
  }
}

function restoreQueryCacheSnapshot(): void {
  const storage = getQueryCacheStorage();
  if (!storage) {
    return;
  }

  try {
    const rawPayload = storage.getItem(QUERY_CACHE_STORAGE_KEY);
    if (!rawPayload) {
      return;
    }

    const payload = JSON.parse(rawPayload) as PersistedQueryCachePayload;
    const isValidPayload =
      Boolean(payload?.persistedAt) && Boolean(payload?.dehydratedState);
    if (!isValidPayload) {
      storage.removeItem(QUERY_CACHE_STORAGE_KEY);

      return;
    }

    const isExpired = Date.now() - payload.persistedAt > QUERY_CACHE_TTL_MS;
    if (isExpired) {
      storage.removeItem(QUERY_CACHE_STORAGE_KEY);

      return;
    }

    hydrate(queryClient, payload.dehydratedState);
  } catch {
    try {
      storage.removeItem(QUERY_CACHE_STORAGE_KEY);
    } catch {
      void 0;
    }
  }
}

function scheduleQueryCachePersistence(): void {
  if (persistTimer) {
    clearTimeout(persistTimer);
  }
  persistTimer = setTimeout(() => {
    saveQueryCacheSnapshot();
  }, QUERY_CACHE_PERSIST_DEBOUNCE_MS);
}

interface ProviderProps {
  children: ReactNode;
}

export function Provider(props: ProviderProps) {
  if (!hasRestoredPersistedQueryCache) {
    restoreQueryCacheSnapshot();
    hasRestoredPersistedQueryCache = true;
  }

  useEffect(() => {
    const unsubscribe = queryClient
      .getQueryCache()
      .subscribe(() => scheduleQueryCachePersistence());

    const handlePageHide = () => {
      saveQueryCacheSnapshot();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', handlePageHide);
    }

    return () => {
      unsubscribe();
      if (persistTimer) {
        clearTimeout(persistTimer);
        persistTimer = null;
      }

      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', handlePageHide);
      }
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {props.children}
    </QueryClientProvider>
  );
}
