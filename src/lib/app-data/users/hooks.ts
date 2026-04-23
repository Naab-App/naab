import {
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@/lib/react-query-compat';
import type { MutationCallbacks } from '../common/types';
import { onSettledUser } from './cache-utils';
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
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: functions.updateUser,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledUser(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useDeleteUser: (
    options?: MutationCallbacks<
      DeleteUserResponse,
      DeleteUserRequest | undefined,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: functions.deleteUser,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledUser(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useChangeEmail: (
    options?: MutationCallbacks<
      ChangeEmailResponse,
      ChangeEmailRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.changeEmail,
      mutationFn: functions.changeEmail,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledUser(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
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
      onSettled: (data, error, variables) => {
        onSettledUser(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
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
