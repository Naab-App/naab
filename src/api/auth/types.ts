import type { UseQueryOptions } from '@tanstack/react-query';

export type SessionResponse = Awaited<
  ReturnType<typeof import('@/lib/auth-client').authClient.getSession>
>;
export type ListAccountsResponse = Awaited<
  ReturnType<typeof import('./requests').functions.listAccounts>
>;

export type AuthQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
