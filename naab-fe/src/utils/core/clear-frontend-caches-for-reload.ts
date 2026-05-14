import { getRouterInstance } from '@/lib/routing/router';

async function ignoreCacheResetError(
  operation: () => Promise<void>
): Promise<void> {
  try {
    await operation();
  } catch {
    void 0;
  }
}

async function clearRouterCache(): Promise<void> {
  const router = getRouterInstance();

  if (!router) {
    return;
  }

  router.clearCache();
  await router.invalidate({
    sync: true,
    forcePending: true
  });
}

async function clearBrowserCacheStorage(): Promise<void> {
  if (typeof window === 'undefined' || typeof caches === 'undefined') {
    return;
  }

  await Promise.allSettled(
    (await caches.keys()).map((cacheKey) => caches.delete(cacheKey))
  );
}

/**
 * Clears TanStack Router loader/cache-related state and browser Cache Storage
 * (Workbox / SW precache) without touching persisted Convex/TanStack Query data.
 */
export async function clearFrontendCachesForAppReload(): Promise<void> {
  await ignoreCacheResetError(clearRouterCache);
  await ignoreCacheResetError(clearBrowserCacheStorage);
}
