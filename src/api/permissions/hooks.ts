import {
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { STALE_TIME } from '../common';
import { keys } from './keys';
import { functions } from './requests';
import type {
  MemberPermissionsResponse,
  PermissionsQueryOptions,
  SetMemberPermissionsRequest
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
      { memberId: string; body: SetMemberPermissionsRequest },
      undefined
    >
  ) => {
    const queryClient = useQueryClient();
    type Variables = { memberId: string; body: SetMemberPermissionsRequest };

    return useMutation<MemberPermissionsResponse, Error, Variables, undefined>({
      mutationKey: keys.setMember,
      mutationFn: ({ memberId, body }: Variables) =>
        functions.setMemberPermissions(memberId, body),
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData(keys.member(variables.memberId), data);
        queryClient.invalidateQueries({
          queryKey: keys.member(variables.memberId)
        });
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useResetMemberPermissions: (
    options?: MutationCallbacks<MemberPermissionsResponse, string, undefined>
  ) => {
    const queryClient = useQueryClient();

    return useMutation<MemberPermissionsResponse, Error, string, undefined>({
      mutationKey: keys.resetMember,
      mutationFn: functions.resetMemberPermissions,
      onSuccess: (data, memberId, context) => {
        queryClient.setQueryData(keys.member(memberId), data);
        queryClient.invalidateQueries({
          queryKey: keys.member(memberId)
        });
        options?.onSuccess?.(data, memberId, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  }
};

export const permissions = hooks;
