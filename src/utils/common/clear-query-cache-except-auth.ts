import type { QueryClient, QueryKey } from '@tanstack/react-query';

function isAuthQueryKey(queryKey: QueryKey): boolean {
  return Array.isArray(queryKey) && queryKey[0] === 'auth';
}

function isNonAuthQuery(queryKey: QueryKey): boolean {
  return !isAuthQueryKey(queryKey);
}

export async function clearQueryCacheExceptAuth(
  queryClient: QueryClient
): Promise<void> {
  await queryClient.cancelQueries({
    predicate: (query) => isNonAuthQuery(query.queryKey)
  });

  queryClient.removeQueries({
    predicate: (query) => isNonAuthQuery(query.queryKey)
  });
}
