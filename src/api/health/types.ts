import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type HealthResponse =
  paths['/api/v1/health']['get']['responses']['200']['content']['application/json'];

export type DetailedHealthResponse =
  paths['/api/v1/health/detailed']['get']['responses']['200']['content']['application/json'];

export type HealthQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;


