import { type UseQueryOptions, useQuery } from '@tanstack/react-query';

import { authKeys } from './keys';
import { getSessionFn } from './requests';
import type { SessionResponse } from './types';

export const auth = {
  useGetSession: (options?: UseQueryOptions<SessionResponse, Error>) => {
    return useQuery({
      queryKey: authKeys.session,
      queryFn: getSessionFn,
      ...options
    });
  }
};
