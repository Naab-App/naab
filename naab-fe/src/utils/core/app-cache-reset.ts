import { clearPersistedQueryCache } from '@/lib/convex/query-persistence';
import { getRouterInstance } from '@/lib/routing/router';
import { reloadAppToLatestVersion } from '@/utils/core/app-version';

export function isAppCacheResetEnabled(): boolean {
  return import.meta.env.DEV || import.meta.env.MODE === 'preview';
}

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

export async function resetAppCacheAndReload(): Promise<void> {
  if (typeof window === 'undefined' || !isAppCacheResetEnabled()) {
    return;
  }

  await ignoreCacheResetError(clearPersistedQueryCache);
  await ignoreCacheResetError(clearRouterCache);
  await ignoreCacheResetError(clearBrowserCacheStorage);
  await reloadAppToLatestVersion();
}
