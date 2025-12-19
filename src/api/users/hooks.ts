import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { authKeys } from '@/api/auth';

import { usersKeys } from './keys';
import {
  changeEmailFn,
  changePasswordFn,
  deleteUserFn,
  getAccountInfoFn,
  requestPasswordResetFn,
  resetPasswordFn,
  sendVerificationEmailFn,
  updateUserFn
} from './requests';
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

export const users = {
  useGetAccountInfo: (options?: UseQueryOptions<AccountInfoResponse, Error>) => {
    return useQuery({
      queryKey: usersKeys.accountInfo,
      queryFn: getAccountInfoFn,
      ...options
    });
  },

  useUpdateUser: (
    options?: UseMutationOptions<UpdateUserResponse, Error, UpdateUserRequest | undefined>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: usersKeys.update,
      mutationFn: updateUserFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        queryClient.invalidateQueries({ queryKey: usersKeys.all });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteUser: (
    options?: UseMutationOptions<DeleteUserResponse, Error, DeleteUserRequest | undefined>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: usersKeys.delete,
      mutationFn: deleteUserFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        queryClient.invalidateQueries({ queryKey: usersKeys.all });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useChangeEmail: (
    options?: UseMutationOptions<ChangeEmailResponse, Error, ChangeEmailRequest>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: usersKeys.changeEmail,
      mutationFn: changeEmailFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useChangePassword: (
    options?: UseMutationOptions<ChangePasswordResponse, Error, ChangePasswordRequest>
  ) => {
    return useMutation({
      mutationKey: usersKeys.changePassword,
      mutationFn: changePasswordFn,
      ...options
    });
  },

  useSendVerificationEmail: (
    options?: UseMutationOptions<
      SendVerificationEmailResponse,
      Error,
      SendVerificationEmailRequest | undefined
    >
  ) => {
    return useMutation({
      mutationKey: usersKeys.sendVerificationEmail,
      mutationFn: sendVerificationEmailFn,
      ...options
    });
  },

  useRequestPasswordReset: (
    options?: UseMutationOptions<
      RequestPasswordResetResponse,
      Error,
      RequestPasswordResetRequest
    >
  ) => {
    return useMutation({
      mutationKey: usersKeys.requestPasswordReset,
      mutationFn: requestPasswordResetFn,
      ...options
    });
  },

  useResetPassword: (
    options?: UseMutationOptions<ResetPasswordResponse, Error, ResetPasswordRequest>
  ) => {
    return useMutation({
      mutationKey: usersKeys.resetPassword,
      mutationFn: resetPasswordFn,
      ...options
    });
  }
};


