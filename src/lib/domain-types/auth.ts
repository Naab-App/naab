import type { LegacyDataHookOptions } from './legacy-query-options';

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
  ReturnType<typeof import('@/lib/auth-accounts').listCurrentUserAuthAccounts>
>;

export type AuthQueryOptions<TData> = LegacyDataHookOptions<TData>;
