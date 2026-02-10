import {
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { api } from '@/api';

import {
  onErrorUser,
  onMutateUserAction,
  onSettledUser,
  type UserOptimisticContext
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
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

export const hooks = {
  useGetAccountInfo: (
    options?: UseQueryOptions<AccountInfoResponse, Error>
  ) => {
    return useQuery({
      queryKey: keys.accountInfo,
      queryFn: functions.getAccountInfo,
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
      mutationKey: keys.update,
      mutationFn: functions.updateUser,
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
      mutationKey: keys.delete,
      mutationFn: functions.deleteUser,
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
      mutationKey: keys.changeEmail,
      mutationFn: functions.changeEmail,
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
      mutationKey: keys.changePassword,
      mutationFn: functions.changePassword,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: api.auth.keys.getSession });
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
      mutationKey: keys.sendVerificationEmail,
      mutationFn: functions.sendVerificationEmail,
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
      mutationKey: keys.requestPasswordReset,
      mutationFn: functions.requestPasswordReset,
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
      mutationKey: keys.resetPassword,
      mutationFn: functions.resetPassword,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  }
};

export const users = hooks;
