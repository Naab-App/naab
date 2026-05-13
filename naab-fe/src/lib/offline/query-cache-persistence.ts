import { getOfflineQueryCacheScope } from '@/lib/offline/query-cache-scope';
import {
  type DehydratedState,
  type QueryClient,
  dehydrate,
  hydrate
} from '@tanstack/react-query';

const DB_NAME = 'naab-offline-cache';
const DB_VERSION = 1;
const STORE_NAME = 'query-cache';
const QUERY_CACHE_KEY = 'react-query:v1';
const CACHE_BUSTER = 'query-cache-v2';
const MAX_CACHE_AGE_MS = 1000 * 60 * 60 * 24 * 7;
const SAVE_THROTTLE_MS = 2500;

interface PersistedOfflineQueryCache {
  buster: string;
  scope: string;
  savedAt: number;
  clientState: DehydratedState;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function canUseIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function waitForTransaction(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('IndexedDB transaction failed'));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function openDatabase(): Promise<IDBDatabase> {
  if (!canUseIndexedDb()) {
    return Promise.reject(new Error('IndexedDB is not available'));
  }

  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;

    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (error) {
      reject(error);

      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open offline cache'));
    request.onblocked = () =>
      reject(new Error('Offline cache database upgrade was blocked'));
  });

  return dbPromise;
}

function isPersistedOfflineQueryCache(
  value: unknown
): value is PersistedOfflineQueryCache {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const record = value as Partial<PersistedOfflineQueryCache>;

  return (
    record.buster === CACHE_BUSTER &&
    typeof record.scope === 'string' &&
    typeof record.savedAt === 'number' &&
    !!record.clientState &&
    typeof record.clientState === 'object' &&
    Array.isArray(record.clientState.queries)
  );
}

async function readPersistedCache(): Promise<PersistedOfflineQueryCache | null> {
  const db = await openDatabase();
  const transaction = db.transaction(STORE_NAME, 'readonly');
  const value = await requestToPromise<unknown>(
    transaction.objectStore(STORE_NAME).get(QUERY_CACHE_KEY)
  );
  await waitForTransaction(transaction).catch(() => undefined);

  return isPersistedOfflineQueryCache(value) ? value : null;
}

async function writePersistedCache(
  cache: PersistedOfflineQueryCache
): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(STORE_NAME, 'readwrite');

  transaction.objectStore(STORE_NAME).put(cache, QUERY_CACHE_KEY);
  await waitForTransaction(transaction);
}

async function deletePersistedCache(): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(STORE_NAME, 'readwrite');

  transaction.objectStore(STORE_NAME).delete(QUERY_CACHE_KEY);
  await waitForTransaction(transaction);
}

function isCacheExpired(cache: PersistedOfflineQueryCache): boolean {
  return Date.now() - cache.savedAt > MAX_CACHE_AGE_MS;
}

export async function restoreOfflineQueryCache(
  queryClient: QueryClient
): Promise<boolean> {
  if (!canUseIndexedDb()) {
    return false;
  }

  const scope = getOfflineQueryCacheScope();
  if (!scope) {
    await deletePersistedCache().catch(() => undefined);

    return false;
  }

  const cache = await readPersistedCache().catch(() => null);
  if (!cache) {
    return false;
  }

  if (isCacheExpired(cache) || cache.scope !== scope) {
    await deletePersistedCache().catch(() => undefined);

    return false;
  }

  hydrate(queryClient, cache.clientState);

  return true;
}

export async function clearOfflineQueryCache(): Promise<void> {
  if (!canUseIndexedDb()) {
    return;
  }

  await deletePersistedCache().catch(() => undefined);
}

async function saveOfflineQueryCache(queryClient: QueryClient): Promise<void> {
  if (!canUseIndexedDb()) {
    return;
  }

  const scope = getOfflineQueryCacheScope();
  if (!scope) {
    await deletePersistedCache().catch(() => undefined);

    return;
  }

  const clientState = dehydrate(queryClient, {
    shouldDehydrateQuery: (query) =>
      query.state.status === 'success' && query.state.data !== undefined
  });

  if (clientState.queries.length === 0) {
    return;
  }

  await writePersistedCache({
    buster: CACHE_BUSTER,
    scope,
    savedAt: Date.now(),
    clientState
  });
}

export function startOfflineQueryCachePersistence(
  queryClient: QueryClient
): () => void {
  if (typeof window === 'undefined' || !canUseIndexedDb()) {
    return () => undefined;
  }

  let saveTimeoutId: number | null = null;
  let isSaveRunning = false;
  let shouldSaveAgain = false;

  const runSave = () => {
    if (isSaveRunning) {
      shouldSaveAgain = true;

      return;
    }

    isSaveRunning = true;
    void saveOfflineQueryCache(queryClient)
      .catch(() => undefined)
      .finally(() => {
        isSaveRunning = false;
        if (shouldSaveAgain) {
          shouldSaveAgain = false;
          scheduleSave();
        }
      });
  };

  const scheduleSave = () => {
    if (saveTimeoutId !== null) {
      return;
    }

    saveTimeoutId = window.setTimeout(() => {
      saveTimeoutId = null;
      runSave();
    }, SAVE_THROTTLE_MS);
  };

  const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
    if (
      event.type === 'added' ||
      event.type === 'removed' ||
      event.type === 'updated'
    ) {
      scheduleSave();
    }
  });

  const handlePageHide = () => {
    if (saveTimeoutId !== null) {
      window.clearTimeout(saveTimeoutId);
      saveTimeoutId = null;
    }

    runSave();
  };

  window.addEventListener('pagehide', handlePageHide);
  scheduleSave();

  return () => {
    unsubscribe();
    window.removeEventListener('pagehide', handlePageHide);
    if (saveTimeoutId !== null) {
      window.clearTimeout(saveTimeoutId);
    }
  };
}
