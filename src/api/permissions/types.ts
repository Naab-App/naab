import type { UseQueryOptions } from '@tanstack/react-query';

export interface MyPermissionsResponse {
  isOwner: boolean;
  role: string;
  permissions: string[];
  dentistId: string | null;
}

export type PermissionsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
