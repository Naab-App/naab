import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { STALE_TIME } from '../common/constants';
import type {
  IdBodyMutationVariables,
  MutationCallbacks
} from '../common/types';
import {
  type MemberPermissionsOptimisticContext,
  onErrorMemberPermissions,
  onMutateResetMemberPermissions,
  onMutateSetMemberPermissions
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  MemberPermissionsResponse,
  PermissionsQueryOptions,
  SetMemberPermissionsRequest
} from './types';

type SetMemberPermissionsVariables = IdBodyMutationVariables<
  'memberId',
  SetMemberPermissionsRequest
>;

export const hooks = {
  useGetMyPermissions: (
    options?: PermissionsQueryOptions<
      Awaited<ReturnType<typeof functions.getMyPermissions>>
    >,
    params?: { organizationId?: string | null; userId?: string | null }
  ) => {
    return useQuery({
      queryKey: keys.my({
        organizationId: params?.organizationId,
        userId: params?.userId
      }),
      queryFn: functions.getMyPermissions,
      staleTime: options?.staleTime,
      ...options
    });
  },

  useGetGroupedPermissions: (
    options?: PermissionsQueryOptions<
      Awaited<ReturnType<typeof functions.getGroupedPermissions>>
    >
  ) => {
    return useQuery({
      queryKey: keys.grouped(),
      queryFn: functions.getGroupedPermissions,
      staleTime: options?.staleTime ?? STALE_TIME.LONG,
      ...options
    });
  },

  useGetMemberPermissions: (
    memberId: string,
    options?: PermissionsQueryOptions<
      Awaited<ReturnType<typeof functions.getMemberPermissions>>
    >
  ) => {
    return useQuery({
      queryKey: keys.member(memberId),
      queryFn: () => functions.getMemberPermissions(memberId),
      enabled: !!memberId,
      staleTime: options?.staleTime ?? STALE_TIME.DEFAULT,
      ...options
    });
  },

  useSetMemberPermissions: (
    options?: MutationCallbacks<
      MemberPermissionsResponse,
      SetMemberPermissionsVariables,
      MemberPermissionsOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      MemberPermissionsResponse,
      Error,
      SetMemberPermissionsVariables,
      MemberPermissionsOptimisticContext
    >({
      mutationKey: keys.setMember,
      mutationFn: ({ memberId, body }: SetMemberPermissionsVariables) =>
        functions.setMemberPermissions(memberId, body),
      onMutate: async (variables) => {
        const context = await onMutateSetMemberPermissions(
          queryClient,
          variables.memberId,
          variables.body
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData(keys.member(variables.memberId), data);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorMemberPermissions(queryClient, variables.memberId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useResetMemberPermissions: (
    options?: MutationCallbacks<
      MemberPermissionsResponse,
      string,
      MemberPermissionsOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      MemberPermissionsResponse,
      Error,
      string,
      MemberPermissionsOptimisticContext
    >({
      mutationKey: keys.resetMember,
      mutationFn: functions.resetMemberPermissions,
      onMutate: async (memberId) => {
        const context = await onMutateResetMemberPermissions(
          queryClient,
          memberId
        );
        await options?.onMutate?.(memberId);

        return context;
      },
      onSuccess: (data, memberId, context) => {
        queryClient.setQueryData(keys.member(memberId), data);
        options?.onSuccess?.(data, memberId, context);
      },
      onError: (error, variables, context) => {
        onErrorMemberPermissions(queryClient, variables, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  }
};

export const permissions = hooks;
