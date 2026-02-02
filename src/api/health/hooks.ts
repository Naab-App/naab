import type { UseQueryOptions } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { DetailedHealthResponse, HealthResponse } from './types';

export const hooks = {
  useGetHealth: (options?: UseQueryOptions<HealthResponse, Error>) => {
    return useQuery({
      queryKey: keys.basic,
      queryFn: functions.getHealth,
      ...options
    });
  },
  useGetDetailedHealth: (
    options?: UseQueryOptions<DetailedHealthResponse, Error>
  ) => {
    return useQuery({
      queryKey: keys.detailed,
      queryFn: functions.getDetailedHealth,
      ...options
    });
  }
};

export const health = hooks;
