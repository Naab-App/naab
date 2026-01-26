import { apiClient } from '@/api/openapi-instance';

import type {
  AccountInfoResponse,
  ChangeEmailRequest,
  ChangeEmailResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
  DeleteUserRequest,
  DeleteUserResponse,
  RequestPasswordResetRequest,
  RequestPasswordResetResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  SendVerificationEmailRequest,
  SendVerificationEmailResponse,
  UpdateUserRequest,
  UpdateUserResponse
} from './types';

export async function getAccountInfoFn() {
  const response = await apiClient.GET('/api/auth/account-info');

  if (response.data === undefined) {
    throw new Error('No data returned from get account info');
  }

  return response.data as AccountInfoResponse;
}

export async function updateUserFn(body?: UpdateUserRequest) {
  const response = await apiClient.POST(
    '/api/auth/update-user',
    body ? { body } : {}
  );

  if (response.data === undefined) {
    throw new Error('No data returned from update user');
  }

  return response.data as UpdateUserResponse;
}

export async function deleteUserFn(body?: DeleteUserRequest) {
  const response = await apiClient.POST(
    '/api/auth/delete-user',
    body ? { body } : {}
  );

  if (response.data === undefined) {
    throw new Error('No data returned from delete user');
  }

  return response.data as DeleteUserResponse;
}

export async function changeEmailFn(body: ChangeEmailRequest) {
  const response = await apiClient.POST('/api/auth/change-email', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from change email');
  }

  return response.data as ChangeEmailResponse;
}

export async function changePasswordFn(body: ChangePasswordRequest) {
  const response = await apiClient.POST('/api/auth/change-password', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from change password');
  }

  return response.data as ChangePasswordResponse;
}

export async function sendVerificationEmailFn(
  body?: SendVerificationEmailRequest
) {
  const response = await apiClient.POST(
    '/api/auth/send-verification-email',
    body ? { body } : {}
  );

  if (response.data === undefined) {
    throw new Error('No data returned from send verification email');
  }

  return response.data as SendVerificationEmailResponse;
}

export async function requestPasswordResetFn(
  body: RequestPasswordResetRequest
) {
  const response = await apiClient.POST('/api/auth/request-password-reset', {
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from request password reset');
  }

  return response.data as RequestPasswordResetResponse;
}

export async function resetPasswordFn(body: ResetPasswordRequest) {
  const response = await apiClient.POST('/api/auth/reset-password', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from reset password');
  }

  return response.data as ResetPasswordResponse;
}
