import type { QueryClient, QueryKey } from '@/lib/react-query-compat';

function isAuthQueryKey(queryKey: QueryKey): boolean {
  return Array.isArray(queryKey) && queryKey[0] === 'auth';
}

function isPreservedOnClinicSwitch(queryKey: QueryKey): boolean {
  if (!Array.isArray(queryKey) || queryKey.length < 2) return false;

  const [domain, sub] = queryKey as [string, string, ...unknown[]];
  if (domain !== 'clinics') return false;

  return (
    sub === 'list' ||
    sub === 'list-with-owner' ||
    (sub === 'invitations' && queryKey[2] === 'user')
  );
}

function shouldRemoveQuery(queryKey: QueryKey): boolean {
  return !isAuthQueryKey(queryKey) && !isPreservedOnClinicSwitch(queryKey);
}

export async function clearQueryCacheExceptAuth(
  queryClient: QueryClient
): Promise<void> {
  await queryClient.cancelQueries({
    predicate: (query) => shouldRemoveQuery(query.queryKey)
  });

  queryClient.removeQueries({
    predicate: (query) => shouldRemoveQuery(query.queryKey)
  });
}
