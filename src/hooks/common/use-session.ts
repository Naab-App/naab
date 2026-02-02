import { useQuery } from '@tanstack/react-query';

import { api } from '@/api';

export function useSession() {
  const query = useQuery(api.auth.queryOptions.session());

  return {
    data: query.data?.data ?? null,
    isPending: query.isPending,
    isLoading: query.isLoading,
    error: query.error
  };
}
