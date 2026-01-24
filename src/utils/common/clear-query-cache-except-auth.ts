import type { QueryClient, QueryKey } from '@tanstack/react-query';

function isAuthQueryKey(queryKey: QueryKey): boolean {
  return Array.isArray(queryKey) && queryKey[0] === 'auth';
}

export async function clearQueryCacheExceptAuth(
  queryClient: QueryClient
): Promise<void> {
  await queryClient.cancelQueries({
    predicate: (query) => !isAuthQueryKey(query.queryKey)
  });

  queryClient.removeQueries({
    predicate: (query) => !isAuthQueryKey(query.queryKey)
  });
}

