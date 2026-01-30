import { authKeys } from '@/api/auth';
import {
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import {
  type UserOptimisticContext,
  onErrorUser,
  onMutateUserAction,
  onSettledUser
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

interface MutationCallbacks<TData, TVariables, TContext> {
  onMutate?: (
    variables: TVariables
  ) => Promise<TContext | undefined> | TContext | undefined;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onError?: (
    error: Error,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

export const users = {
  useGetAccountInfo: (
    options?: UseQueryOptions<AccountInfoResponse, Error>
  ) => {
    return useQuery({
      queryKey: usersKeys.accountInfo,
      queryFn: getAccountInfoFn,
      ...options
    });
  },

  useUpdateUser: (
    options?: MutationCallbacks<
      UpdateUserResponse,
      UpdateUserRequest | undefined,
      UserOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: usersKeys.update,
      mutationFn: updateUserFn,
      onMutate: async (request) => {
        const context = await onMutateUserAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorUser(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledUser(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteUser: (
    options?: MutationCallbacks<
      DeleteUserResponse,
      DeleteUserRequest | undefined,
      UserOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: usersKeys.delete,
      mutationFn: deleteUserFn,
      onMutate: async (request) => {
        const context = await onMutateUserAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorUser(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledUser(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useChangeEmail: (
    options?: MutationCallbacks<
      ChangeEmailResponse,
      ChangeEmailRequest,
      UserOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: usersKeys.changeEmail,
      mutationFn: changeEmailFn,
      onMutate: async (request) => {
        const context = await onMutateUserAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorUser(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledUser(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useChangePassword: (
    options?: MutationCallbacks<
      ChangePasswordResponse,
      ChangePasswordRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: usersKeys.changePassword,
      mutationFn: changePasswordFn,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useSendVerificationEmail: (
    options?: MutationCallbacks<
      SendVerificationEmailResponse,
      SendVerificationEmailRequest | undefined,
      void
    >
  ) => {
    return useMutation({
      mutationKey: usersKeys.sendVerificationEmail,
      mutationFn: sendVerificationEmailFn,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  },

  useRequestPasswordReset: (
    options?: MutationCallbacks<
      RequestPasswordResetResponse,
      RequestPasswordResetRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: usersKeys.requestPasswordReset,
      mutationFn: requestPasswordResetFn,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  },

  useResetPassword: (
    options?: MutationCallbacks<
      ResetPasswordResponse,
      ResetPasswordRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: usersKeys.resetPassword,
      mutationFn: resetPasswordFn,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  }
};
