import type { ConvexCurrentUser } from '@/lib/convex/api';
import type { LegacyDataHookOptions } from './legacy-query-options';

export interface AccountInfoResponse {
  user: {
    id: string;
    name?: string;
    email?: string;
    image?: string;
    emailVerified: boolean;
  };
  data: Record<string, unknown>;
}

export interface UpdateUserRequest {
  name?: string;
  image?: string | null;
}

export type UpdateUserResponse = ConvexCurrentUser;

export interface DeleteUserRequest {
  password?: string;
}
export type DeleteUserResponse = { success: boolean };

export interface ChangeEmailRequest {
  newEmail: string;
  callbackURL?: string;
}
export type ChangeEmailResponse = { success: boolean };

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
export type ChangePasswordResponse = { success: boolean };

export interface SendVerificationEmailRequest {
  callbackURL?: string;
}
export type SendVerificationEmailResponse = { success: boolean };

export interface RequestPasswordResetRequest {
  email: string;
  redirectTo?: string;
}
export type RequestPasswordResetResponse = { success: boolean };

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}
export type ResetPasswordResponse = { success: boolean };

export type UsersQueryOptions<TData> = LegacyDataHookOptions<TData>;
