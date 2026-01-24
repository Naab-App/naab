import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type MyPermissionsResponse =
  paths['/api/v1/roles/me/permissions']['get']['responses']['200']['content']['application/json'];

export type PermissionsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
