import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type CurrentUserResponse = FunctionReturnType<
  typeof api.users.getCurrentUser
>;
export type CurrentUser = NonNullable<CurrentUserResponse>;

export type CurrentUserAuthAccountsResponse = FunctionReturnType<
  typeof api.users.listCurrentUserAuthAccounts
>;
export type CurrentUserAuthAccount = CurrentUserAuthAccountsResponse[number];

export type GetCurrentUserQueryParams = FunctionArgs<
  typeof api.users.getCurrentUser
>;
export type GetCurrentUserAuthAccountsQueryParams = FunctionArgs<
  typeof api.users.listCurrentUserAuthAccounts
>;

export interface ConvexAuthSessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

export interface ConvexAuthSession {
  isAuthenticated: boolean;
  user: ConvexAuthSessionUser | null;
}

export interface SessionResponse {
  data: {
    session: {
      activeOrganizationId: string | null;
    };
    user: ConvexAuthSessionUser & {
      image?: string | null;
      isSuperAdmin?: boolean;
    };
  } | null;
  error: unknown;
}

export interface WaitForConvexAuthSessionOptions {
  maxAttempts?: number;
  retryDelayMs?: number;
}

export interface AuthQueryOptions {
  enabled?: boolean;
}
