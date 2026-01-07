import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { authKeys } from '@/api/auth';
import {
  onErrorUser,
  onMutateUserAction,
  onSettledUser,
  type UserOptimisticContext
} from './cache-utils';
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

const STALE_TIME = 1000 * 60 * 5;

export const users = {
  useGetAccountInfo: (options?: UseQueryOptions<AccountInfoResponse, Error>) => {
    return useQuery({
      queryKey: usersKeys.accountInfo,
      queryFn: getAccountInfoFn,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useUpdateUser: (
    options?: UseMutationOptions<
      UpdateUserResponse,
      Error,
      UpdateUserRequest | undefined,
      UserOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: usersKeys.update,
      mutationFn: updateUserFn,
      onMutate: async (request, mutationCtx) => {
        const context = await onMutateUserAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorUser(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledUser(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useDeleteUser: (
    options?: UseMutationOptions<
      DeleteUserResponse,
      Error,
      DeleteUserRequest | undefined,
      UserOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: usersKeys.delete,
      mutationFn: deleteUserFn,
      onMutate: async (request, mutationCtx) => {
        const context = await onMutateUserAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorUser(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledUser(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useChangeEmail: (
    options?: UseMutationOptions<
      ChangeEmailResponse,
      Error,
      ChangeEmailRequest,
      UserOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: usersKeys.changeEmail,
      mutationFn: changeEmailFn,
      onMutate: async (request, mutationCtx) => {
        const context = await onMutateUserAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorUser(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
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
