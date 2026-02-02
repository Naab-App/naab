import { type UseQueryOptions, useQuery } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { SessionResponse } from './types';

export const hooks = {
  useGetSession: (options?: UseQueryOptions<SessionResponse, Error>) => {
    return useQuery({
      queryKey: keys.session,
      queryFn: functions.getSession,
      ...options
    });
  }
};

export const auth = hooks;
