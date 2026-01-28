import { useQuery } from '@tanstack/react-query';

import { sessionQueryOptions } from '@/api/auth';

export function useSession() {
  const query = useQuery(sessionQueryOptions());

  return {
    data: query.data?.data ?? null,
    isPending: query.isPending,
    isLoading: query.isLoading,
    error: query.error
  };
}
