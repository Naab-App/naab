import { type UseQueryOptions, useQuery } from '@tanstack/react-query';

import { authKeys } from './keys';
import { getSessionFn } from './requests';
import type { SessionResponse } from './types';

const STALE_TIME = 1000 * 60 * 5;

export const auth = {
  useGetSession: (options?: UseQueryOptions<SessionResponse, Error>) => {
    return useQuery({
      queryKey: authKeys.session,
      queryFn: getSessionFn,
      staleTime: STALE_TIME,
      ...options
    });
  }
};
