import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import type {
  CancelStaffInviteResponse,
  GetStaffMembersQueryParams,
  InviteStaffMemberRequest,
  InviteStaffMemberResponse,
  RemoveStaffMemberResponse,
  SetStaffMemberPermissionsRequest,
  SetStaffMemberPermissionsResponse,
  StaffQueryOptions,
  UpdateStaffRoleRequest,
  UpdateStaffRoleResponse
} from '@/lib/convex/data/staff/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetStaffMembers: (
    params?: GetStaffMembersQueryParams,
    options?: StaffQueryOptions
  ) => {
    const query = useQuery({
      ...staffQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetStaffContext: (options?: StaffQueryOptions) => {
    const query = useQuery({
      ...staffQueries.context(undefined, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetStaffPermissionGroups: (options?: StaffQueryOptions) => {
    const query = useQuery({
      ...staffQueries.permissionGroups(undefined, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetStaffMemberPermissions: (
    memberId: string,
    options?: StaffQueryOptions
  ) => {
    const isEnabled = !!memberId && (options?.enabled ?? true);
    const query = useQuery({
      ...staffQueries.memberPermissions(memberId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useInviteStaffMember: (
    options?: MutationCallbacks<
      InviteStaffMemberResponse,
      InviteStaffMemberRequest,
      void
    >
  ) => {
    const inviteStaffMember = useConvexMutation(convexApi.clinicMembers.invite);

    return useConvexMutationRequest({
      mutation: (body: InviteStaffMemberRequest) => inviteStaffMember(body),
      ...options
    });
  },

  useUpdateStaffRole: (
    options?: MutationCallbacks<
      UpdateStaffRoleResponse,
      { memberId: string; body: UpdateStaffRoleRequest },
      void
    >
  ) => {
    const updateStaffRole = useConvexMutation(
      convexApi.clinicMembers.updateRole
    );

    return useConvexMutationRequest({
      mutation: ({ memberId, body }) =>
        updateStaffRole({
          memberId,
          ...body
        }),
      ...options
    });
  },

  useRemoveStaffMember: (
    options?: MutationCallbacks<RemoveStaffMemberResponse, string, void>
  ) => {
    const removeStaffMember = useConvexMutation(convexApi.clinicMembers.remove);

    return useConvexMutationRequest({
      mutation: (memberId: string) => removeStaffMember({ memberId }),
      ...options
    });
  },

  useCancelStaffInvite: (
    options?: MutationCallbacks<CancelStaffInviteResponse, string, void>
  ) => {
    const cancelStaffInvite = useConvexMutation(
      convexApi.clinicMembers.cancelInvite
    );

    return useConvexMutationRequest({
      mutation: (memberId: string) => cancelStaffInvite({ memberId }),
      ...options
    });
  },

  useSetStaffMemberPermissions: (
    options?: MutationCallbacks<
      SetStaffMemberPermissionsResponse,
      { memberId: string; body: SetStaffMemberPermissionsRequest },
      void
    >
  ) => {
    const setStaffMemberPermissions = useConvexMutation(
      convexApi.memberPermissions.setMember
    );

    return useConvexMutationRequest({
      mutation: ({ memberId, body }) =>
        setStaffMemberPermissions({
          memberId,
          ...body
        }),
      ...options
    });
  }
};

export const staff = hooks;
