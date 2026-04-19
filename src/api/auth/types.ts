import type { UseQueryOptions } from '@tanstack/react-query';

export interface SessionResponse {
  data: {
    session: {
      activeOrganizationId: string | null;
    };
    user: {
      id: string;
      name: string;
      email: string;
      emailVerified: boolean;
      image?: string | null;
      createdAt?: string | number | Date | null;
      isSuperAdmin?: boolean;
      [key: string]: unknown;
    };
  } | null;
  error: unknown;
}
export type ListAccountsResponse = Awaited<
  ReturnType<typeof import('@/api/auth/requests').functions.listAccounts>
>;

export type AuthQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
