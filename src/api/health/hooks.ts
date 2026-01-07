import type { UseQueryOptions } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';

import { healthKeys } from './keys';
import { getDetailedHealthFn, getHealthFn } from './requests';
import type { DetailedHealthResponse, HealthResponse } from './types';

const STALE_TIME = 1000 * 60 * 1;

export const health = {
  useGetHealth: (options?: UseQueryOptions<HealthResponse, Error>) => {
    return useQuery({
      queryKey: healthKeys.basic,
      queryFn: getHealthFn,
      staleTime: STALE_TIME,
      ...options
    });
  },
  useGetDetailedHealth: (
    options?: UseQueryOptions<DetailedHealthResponse, Error>
  ) => {
    return useQuery({
      queryKey: healthKeys.detailed,
      queryFn: getDetailedHealthFn,
      staleTime: STALE_TIME,
      ...options
    });
  }
};


