import { api } from '@/lib/app-data';
import { useQuery } from '@/lib/react-query-compat';

export function useSession() {
  const query = useQuery(api.auth.queryOptions.session());

  return {
    data: query.data?.data ?? null,
    isPending: query.isPending,
    isLoading: query.isLoading,
    error: query.error
  };
}
