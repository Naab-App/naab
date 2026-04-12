const ONE_DAY_MS = 1000 * 60 * 60 * 24;

const NON_PERSISTED_QUERY_HEADS = new Set([
  'auth',
  'permissions',
  'remote-assets'
]);

export const PERSISTED_QUERY_CACHE_STORAGE_KEY = 'dms-query-cache-v2';
export const PERSISTED_QUERY_MAX_AGE_MS = ONE_DAY_MS;

export function shouldPersistQueryKey(queryKey: readonly unknown[]): boolean {
  const queryHead = queryKey[0];

  if (typeof queryHead !== 'string') {
    return true;
  }

  return !NON_PERSISTED_QUERY_HEADS.has(queryHead);
}
