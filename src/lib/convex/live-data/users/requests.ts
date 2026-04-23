import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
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
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getAccountInfoFn(): Promise<AccountInfoResponse> {
  const user = await requireConvexClient().query(
    convexApi.users.getCurrentUser,
    {}
  );
  if (!user) {
    throw new Error('Not authenticated');
  }

  return {
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      image: user.image,
      emailVerified: Boolean(user.emailVerificationTime)
    },
    data: {}
  };
}

async function updateUserFn(
  body?: UpdateUserRequest
): Promise<UpdateUserResponse> {
  if (!body) {
    return (await requireConvexClient().mutation(
      convexApi.settings.updateCurrentUser,
      {}
    )) as UpdateUserResponse;
  }

  return (await requireConvexClient().mutation(
    convexApi.settings.updateCurrentUser,
    {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.image !== undefined ? { image: body.image } : {})
    }
  )) as UpdateUserResponse;
}

async function deleteUserFn(
  _body?: DeleteUserRequest
): Promise<DeleteUserResponse> {
  void _body;
  throw new Error('Account deletion is not available from this client.');
}

async function changeEmailFn(
  _body: ChangeEmailRequest
): Promise<ChangeEmailResponse> {
  void _body;
  throw new Error('Change email is not available from this client.');
}

async function changePasswordFn(
  _body: ChangePasswordRequest
): Promise<ChangePasswordResponse> {
  void _body;
  throw new Error('Change password is not available from this client.');
}

async function sendVerificationEmailFn(
  _body?: SendVerificationEmailRequest
): Promise<SendVerificationEmailResponse> {
  void _body;
  throw new Error('Send verification email is not available from this client.');
}

async function requestPasswordResetFn(
  _body: RequestPasswordResetRequest
): Promise<RequestPasswordResetResponse> {
  void _body;
  throw new Error('Request password reset is not available from this client.');
}

async function resetPasswordFn(
  _body: ResetPasswordRequest
): Promise<ResetPasswordResponse> {
  void _body;
  throw new Error('Reset password is not available from this client.');
}

export const functions = {
  getAccountInfo: getAccountInfoFn,
  updateUser: updateUserFn,
  deleteUser: deleteUserFn,
  changeEmail: changeEmailFn,
  changePassword: changePasswordFn,
  sendVerificationEmail: sendVerificationEmailFn,
  requestPasswordReset: requestPasswordResetFn,
  resetPassword: resetPasswordFn
};

export {
  getAccountInfoFn,
  updateUserFn,
  deleteUserFn,
  changeEmailFn,
  changePasswordFn,
  sendVerificationEmailFn,
  requestPasswordResetFn,
  resetPasswordFn
};
