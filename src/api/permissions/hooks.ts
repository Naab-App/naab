import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { STALE_TIME } from '../common/constants';
import type { MutationCallbacks } from '../common/types';
import { keys } from './keys';
import { functions } from './requests';
import type {
  MemberPermissionsResponse,
  PermissionsQueryOptions,
  SetMemberPermissionsRequest
} from './types';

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
    interface Variables {
      memberId: string;
      body: SetMemberPermissionsRequest;
    }

    return useMutation<MemberPermissionsResponse, Error, Variables, undefined>({
      mutationKey: keys.setMember,
      mutationFn: ({ memberId, body }: Variables) =>
        functions.setMemberPermissions(memberId, body),
      onMutate: options?.onMutate,
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData(keys.member(variables.memberId), data);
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
      onMutate: options?.onMutate,
      onSuccess: (data, memberId, context) => {
        queryClient.setQueryData(keys.member(memberId), data);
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
