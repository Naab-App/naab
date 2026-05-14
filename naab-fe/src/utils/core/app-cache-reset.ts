import { clearPersistedQueryCache } from '@/lib/convex/query-persistence';
import { clearFrontendCachesForAppReload } from '@/utils/core/clear-frontend-caches-for-reload';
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

export async function resetAppCacheAndReload(): Promise<void> {
  if (typeof window === 'undefined' || !isAppCacheResetEnabled()) {
    return;
  }

  await ignoreCacheResetError(clearPersistedQueryCache);
  await clearFrontendCachesForAppReload();
  await reloadAppToLatestVersion();
}
