import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type AccountInfoResponse =
  paths['/api/auth/account-info']['get']['responses']['200']['content']['application/json'];

export type UpdateUserRequest = NonNullable<
  paths['/api/auth/update-user']['post']['requestBody']
>['content']['application/json'];
export type UpdateUserResponse =
  paths['/api/auth/update-user']['post']['responses']['200']['content']['application/json'];

export type DeleteUserRequest = NonNullable<
  paths['/api/auth/delete-user']['post']['requestBody']
>['content']['application/json'];
export type DeleteUserResponse =
  paths['/api/auth/delete-user']['post']['responses']['200']['content']['application/json'];

export type ChangeEmailRequest =
  paths['/api/auth/change-email']['post']['requestBody']['content']['application/json'];
export type ChangeEmailResponse =
  paths['/api/auth/change-email']['post']['responses']['200']['content']['application/json'];

export type ChangePasswordRequest =
  paths['/api/auth/change-password']['post']['requestBody']['content']['application/json'];
export type ChangePasswordResponse =
  paths['/api/auth/change-password']['post']['responses']['200']['content']['application/json'];

export type SendVerificationEmailRequest = NonNullable<
  paths['/api/auth/send-verification-email']['post']['requestBody']
>['content']['application/json'];
export type SendVerificationEmailResponse =
  paths['/api/auth/send-verification-email']['post']['responses']['200']['content']['application/json'];

export type RequestPasswordResetRequest =
  paths['/api/auth/request-password-reset']['post']['requestBody']['content']['application/json'];
export type RequestPasswordResetResponse =
  paths['/api/auth/request-password-reset']['post']['responses']['200']['content']['application/json'];

export type ResetPasswordRequest =
  paths['/api/auth/reset-password']['post']['requestBody']['content']['application/json'];
export type ResetPasswordResponse =
  paths['/api/auth/reset-password']['post']['responses']['200']['content']['application/json'];

export type UsersQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;


