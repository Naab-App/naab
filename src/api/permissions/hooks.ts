import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { STALE_TIME } from '../common';
import { permissionsKeys } from './keys';
import {
  getGroupedPermissionsFn,
  getMemberPermissionsFn,
  getMyPermissionsFn,
  resetMemberPermissionsFn,
  setMemberPermissionsFn
} from './requests';
import type {
  MemberPermissionsResponse,
  PermissionsQueryOptions,
  SetMemberPermissionsRequest
} from './types';

export const permissions = {
  useGetMyPermissions: (
    options?: PermissionsQueryOptions<
      Awaited<ReturnType<typeof getMyPermissionsFn>>
    >,
    params?: { organizationId?: string | null; userId?: string | null }
  ) => {
    return useQuery({
      queryKey: permissionsKeys.my({
        organizationId: params?.organizationId,
        userId: params?.userId
      }),
      queryFn: getMyPermissionsFn,
      ...options
    });
  },

  useGetGroupedPermissions: (
    options?: PermissionsQueryOptions<
      Awaited<ReturnType<typeof getGroupedPermissionsFn>>
    >
  ) => {
    return useQuery({
      queryKey: permissionsKeys.grouped(),
      queryFn: getGroupedPermissionsFn,
      staleTime: STALE_TIME.LONG,
      ...options
    });
  },

  useGetMemberPermissions: (
    memberId: string,
    options?: PermissionsQueryOptions<
      Awaited<ReturnType<typeof getMemberPermissionsFn>>
    >
  ) => {
    return useQuery({
      queryKey: permissionsKeys.member(memberId),
      queryFn: () => getMemberPermissionsFn(memberId),
      enabled: !!memberId,
      staleTime: STALE_TIME.DEFAULT,
      ...options
    });
  },

  useSetMemberPermissions: (
    options?: UseMutationOptions<
      MemberPermissionsResponse,
      Error,
      { memberId: string; body: SetMemberPermissionsRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: permissionsKeys.setMember,
      mutationFn: ({ memberId, body }) => setMemberPermissionsFn(memberId, body),
      ...options,
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: permissionsKeys.member(variables.memberId)
        });
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useResetMemberPermissions: (
    options?: UseMutationOptions<MemberPermissionsResponse, Error, string>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: permissionsKeys.resetMember,
      mutationFn: resetMemberPermissionsFn,
      ...options,
      onSuccess: (data, memberId, context) => {
        queryClient.invalidateQueries({
          queryKey: permissionsKeys.member(memberId)
        });
        options?.onSuccess?.(data, memberId, context);
      }
    });
  }
};
