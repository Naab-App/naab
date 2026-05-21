import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  applyOptimisticStaffInvite,
  applyOptimisticStaffMemberPermissionsUpdate,
  applyOptimisticStaffMemberRemove,
  applyOptimisticStaffRoleUpdate,
  refreshStaffQueriesInBackground,
  replaceOptimisticStaffInvite,
  syncStaffMemberPermissionsToCache,
  syncStaffMemberRemoveToCache,
  syncStaffRoleUpdateToCache
} from '@/lib/convex/data/staff/optimistics';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import type {
  CancelStaffInviteResponse,
  GetStaffMembersQueryParams,
  InviteStaffMemberOptimisticRequest,
  InviteStaffMemberRequest,
  InviteStaffMemberResponse,
  RemoveStaffMemberResponse,
  SetStaffMemberPermissionsRequest,
  SetStaffMemberPermissionsResponse,
  StaffQueryOptions,
  UpdateStaffRoleOptimisticRequest,
  UpdateStaffRoleResponse
} from '@/lib/convex/data/staff/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export const hooks = {
  useGetStaffMembers: (
    params?: GetStaffMembersQueryParams,
    options?: StaffQueryOptions
  ) => {
    const query = useQuery({
      ...staffQueries.list(params, options?.enabled),
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetStaffContext: (options?: StaffQueryOptions) => {
    const query = useQuery({
      ...staffQueries.context(undefined, options?.enabled),
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetStaffPermissionGroups: (options?: StaffQueryOptions) => {
    const query = useQuery({
      ...staffQueries.permissionGroups(undefined, options?.enabled),
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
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
      ...staffQueries.memberPermissions(memberId, isEnabled),
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useInviteStaffMember: (
    options?: MutationCallbacks<
      InviteStaffMemberResponse,
      InviteStaffMemberOptimisticRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const inviteStaffMember = useConvexMutation(convexApi.clinicMembers.invite);

    return useConvexMutationRequest({
      mutation: async (body: InviteStaffMemberOptimisticRequest) => {
        const optimisticInvite = applyOptimisticStaffInvite(queryClient, body);
        const {
          roleName: _roleName,
          userName: _userName,
          userImage: _userImage,
          ...mutationBody
        } = body;

        try {
          const data = await inviteStaffMember(
            mutationBody as InviteStaffMemberRequest
          );
          replaceOptimisticStaffInvite(queryClient, optimisticInvite, data);

          return data;
        } catch (error) {
          optimisticInvite.rollback();
          refreshStaffQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshStaffQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateStaffRole: (
    options?: MutationCallbacks<
      UpdateStaffRoleResponse,
      { memberId: string; body: UpdateStaffRoleOptimisticRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateStaffRole = useConvexMutation(
      convexApi.clinicMembers.updateRole
    );

    return useConvexMutationRequest({
      mutation: async ({ memberId, body }) => {
        const optimisticRole = applyOptimisticStaffRoleUpdate(
          queryClient,
          memberId,
          body
        );
        const { roleName: _roleName, ...mutationBody } = body;

        try {
          const data = await updateStaffRole({
            memberId,
            ...mutationBody
          });
          syncStaffRoleUpdateToCache(queryClient, data);

          return data;
        } catch (error) {
          optimisticRole.rollback();
          refreshStaffQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncStaffRoleUpdateToCache(queryClient, data);
        refreshStaffQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRemoveStaffMember: (
    options?: MutationCallbacks<RemoveStaffMemberResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const removeStaffMember = useConvexMutation(convexApi.clinicMembers.remove);

    return useConvexMutationRequest({
      mutation: async (memberId: string) => {
        const optimisticRemove = applyOptimisticStaffMemberRemove(
          queryClient,
          memberId
        );

        try {
          const data = await removeStaffMember({ memberId });
          syncStaffMemberRemoveToCache(queryClient, data.memberId);

          return data;
        } catch (error) {
          optimisticRemove.rollback();
          refreshStaffQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncStaffMemberRemoveToCache(queryClient, data.memberId);
        refreshStaffQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCancelStaffInvite: (
    options?: MutationCallbacks<CancelStaffInviteResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const cancelStaffInvite = useConvexMutation(
      convexApi.clinicMembers.cancelInvite
    );

    return useConvexMutationRequest({
      mutation: async (memberId: string) => {
        const optimisticCancel = applyOptimisticStaffMemberRemove(
          queryClient,
          memberId
        );

        try {
          const data = await cancelStaffInvite({ memberId });
          syncStaffMemberRemoveToCache(queryClient, data.memberId);

          return data;
        } catch (error) {
          optimisticCancel.rollback();
          refreshStaffQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncStaffMemberRemoveToCache(queryClient, data.memberId);
        refreshStaffQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useSetStaffMemberPermissions: (
    options?: MutationCallbacks<
      SetStaffMemberPermissionsResponse,
      { memberId: string; body: SetStaffMemberPermissionsRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const setStaffMemberPermissions = useConvexMutation(
      convexApi.memberPermissions.setMember
    );

    return useConvexMutationRequest({
      mutation: async ({ memberId, body }) => {
        const optimisticPermissions =
          applyOptimisticStaffMemberPermissionsUpdate(
            queryClient,
            memberId,
            body
          );

        try {
          const data = await setStaffMemberPermissions({
            memberId,
            ...body
          });
          syncStaffMemberPermissionsToCache(queryClient, data);

          return data;
        } catch (error) {
          optimisticPermissions.rollback();
          refreshStaffQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncStaffMemberPermissionsToCache(queryClient, data);
        refreshStaffQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
