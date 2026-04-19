import { api } from '@/api';
import { useQuery } from '@tanstack/react-query';

export function useSession() {
  const query = useQuery(api.auth.queryOptions.session());

  return {
    data: query.data?.data ?? null,
    isPending: query.isPending,
    isLoading: query.isLoading,
    error: query.error
  };
}
