import type { UseQueryOptions } from '@tanstack/react-query';

export type ApiDomainQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
