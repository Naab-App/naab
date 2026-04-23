import { useMutation, useQuery, useQueryClient } from '@/lib/react-query-compat';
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
      void
    >
  ) => {
    const queryClient = useQueryClient();
    interface Variables {
      memberId: string;
      body: SetMemberPermissionsRequest;
    }

    return useMutation<
      MemberPermissionsResponse,
      Error,
      Variables,
      void
    >({
      mutationKey: keys.setMember,
      mutationFn: ({ memberId, body }: Variables) =>
        functions.setMemberPermissions(memberId, body),
      onSuccess: (data, variables) => {
        queryClient.setQueryData(keys.member(variables.memberId), data);
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        void queryClient.invalidateQueries({ queryKey: keys.all });
        options?.onSettled?.(data, error, variables, undefined);
      }
    });
  },

  useResetMemberPermissions: (
    options?: MutationCallbacks<MemberPermissionsResponse, string, void>
  ) => {
    const queryClient = useQueryClient();

    return useMutation<MemberPermissionsResponse, Error, string, void>({
      mutationKey: keys.resetMember,
      mutationFn: functions.resetMemberPermissions,
      onSuccess: (data, memberId) => {
        queryClient.setQueryData(keys.member(memberId), data);
        options?.onSuccess?.(data, memberId, undefined);
      },
      onError: (error, memberId) => {
        options?.onError?.(error, memberId, undefined);
      },
      onSettled: (data, error, memberId) => {
        void queryClient.invalidateQueries({ queryKey: keys.all });
        options?.onSettled?.(data, error, memberId, undefined);
      }
    });
  }
};

export const permissions = hooks;
