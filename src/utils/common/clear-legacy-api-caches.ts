const LEGACY_API_CACHE_PREFIX = 'api-cache';

export async function clearLegacyApiCaches(): Promise<void> {
  if (typeof caches === 'undefined') return;

  try {
    const cacheNames = await caches.keys();
    const legacyCaches = cacheNames.filter((name) =>
      name.startsWith(LEGACY_API_CACHE_PREFIX)
    );

    await Promise.all(legacyCaches.map((name) => caches.delete(name)));
  } catch {
    void 0;
  }
}
