import { api as convexApi } from '@/lib/convex/api';
import {
  applyOptimisticFamilyCreate,
  applyOptimisticFamilyDelete,
  applyOptimisticFamilyMemberRemove,
  applyOptimisticFamilyMembersUpdate,
  applyOptimisticFamilyUpdate,
  removeFamilyFromCache,
  replaceOptimisticFamilyCreate,
  syncFamilyToCache
} from '@/lib/convex/data/families/optimistics';
import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import type {
  CreateFamilyRequest,
  CreateFamilyResponse,
  DeleteFamilyResponse,
  FamiliesQueryOptions,
  GetFamiliesQueryParams,
  ManageFamilyMembersRequest,
  ManageFamilyMembersResponse,
  RemoveFamilyMemberRequest,
  RemoveFamilyMemberResponse,
  UpdateFamilyRequest,
  UpdateFamilyResponse
} from '@/lib/convex/data/families/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const FAMILY_QUERY_NAMES = new Set([
  getFunctionName(convexApi.families.list),
  getFunctionName(convexApi.families.get)
]);

function isFamilyConvexQueryKey(queryKey: readonly unknown[]): boolean {
  return (
    queryKey[0] === 'convexQuery' &&
    typeof queryKey[1] === 'string' &&
    FAMILY_QUERY_NAMES.has(queryKey[1])
  );
}

function refreshFamilyQueriesInBackground(queryClient: QueryClient) {
  void queryClient.invalidateQueries({
    predicate: (query) => isFamilyConvexQueryKey(query.queryKey)
  });
}

export const hooks = {
  useGetFamily: (familyId: string | null, options?: FamiliesQueryOptions) => {
    const isEnabled = !!familyId && (options?.enabled ?? true);
    const query = useQuery({
      ...familyQueries.detail(familyId ?? '', isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetFamilies: (
    params?: GetFamiliesQueryParams,
    options?: FamiliesQueryOptions
  ) => {
    const query = useQuery({
      ...familyQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useCreateFamily: (
    options?: MutationCallbacks<CreateFamilyResponse, CreateFamilyRequest, void>
  ) => {
    const queryClient = useQueryClient();
    const createFamily = useConvexMutation(convexApi.families.create);

    return useConvexMutationRequest({
      mutation: async (body: CreateFamilyRequest) => {
        const optimisticFamily = applyOptimisticFamilyCreate(queryClient, body);

        try {
          const family = await createFamily(body);
          replaceOptimisticFamilyCreate(queryClient, optimisticFamily, family);

          return family;
        } catch (error) {
          optimisticFamily.rollback();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncFamilyToCache(queryClient, data);
        refreshFamilyQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateFamily: (
    options?: MutationCallbacks<
      UpdateFamilyResponse,
      { familyId: string; body: UpdateFamilyRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateFamily = useConvexMutation(convexApi.families.update);

    return useConvexMutationRequest({
      mutation: async ({ familyId, body }) => {
        const rollbackOptimisticUpdate = applyOptimisticFamilyUpdate(
          queryClient,
          familyId,
          body
        );

        try {
          return await updateFamily({
            familyId,
            ...body
          });
        } catch (error) {
          rollbackOptimisticUpdate?.();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncFamilyToCache(queryClient, data);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useManageFamilyMembers: (
    options?: MutationCallbacks<
      ManageFamilyMembersResponse,
      { familyId: string; body: ManageFamilyMembersRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const manageMembers = useConvexMutation(convexApi.families.manageMembers);

    return useConvexMutationRequest({
      mutation: async ({ familyId, body }) => {
        const rollbackOptimisticUpdate = applyOptimisticFamilyMembersUpdate(
          queryClient,
          familyId,
          body
        );

        try {
          return await manageMembers({
            familyId,
            ...body
          });
        } catch (error) {
          rollbackOptimisticUpdate?.();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncFamilyToCache(queryClient, data);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRemoveFamilyMember: (
    options?: MutationCallbacks<
      RemoveFamilyMemberResponse,
      { familyId: string; body: RemoveFamilyMemberRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const removeFamilyMember = useConvexMutation(
      convexApi.families.removeMember
    );

    return useConvexMutationRequest({
      mutation: async ({ familyId, body }) => {
        const rollbackOptimisticUpdate = applyOptimisticFamilyMemberRemove(
          queryClient,
          familyId,
          body.patientId
        );

        try {
          return await removeFamilyMember({
            familyId,
            ...body
          });
        } catch (error) {
          rollbackOptimisticUpdate?.();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncFamilyToCache(queryClient, data);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteFamily: (
    options?: MutationCallbacks<DeleteFamilyResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deleteFamily = useConvexMutation(convexApi.families.remove);

    return useConvexMutationRequest({
      mutation: async (familyId: string) => {
        const rollbackOptimisticDelete = applyOptimisticFamilyDelete(
          queryClient,
          familyId
        );

        try {
          return await deleteFamily({ familyId });
        } catch (error) {
          rollbackOptimisticDelete?.();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        removeFamilyFromCache(queryClient, data.familyId);
        refreshFamilyQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const families = hooks;
