import { api as convexApi } from '@/lib/convex/api';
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
import { useQuery } from '@tanstack/react-query';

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
    const createFamily = useConvexMutation(convexApi.families.create);

    return useConvexMutationRequest({
      mutation: (body: CreateFamilyRequest) => createFamily(body),
      ...options
    });
  },

  useUpdateFamily: (
    options?: MutationCallbacks<
      UpdateFamilyResponse,
      { familyId: string; body: UpdateFamilyRequest },
      void
    >
  ) => {
    const updateFamily = useConvexMutation(convexApi.families.update);

    return useConvexMutationRequest({
      mutation: ({ familyId, body }) =>
        updateFamily({
          familyId,
          ...body
        }),
      ...options
    });
  },

  useManageFamilyMembers: (
    options?: MutationCallbacks<
      ManageFamilyMembersResponse,
      { familyId: string; body: ManageFamilyMembersRequest },
      void
    >
  ) => {
    const manageMembers = useConvexMutation(convexApi.families.manageMembers);

    return useConvexMutationRequest({
      mutation: ({ familyId, body }) =>
        manageMembers({
          familyId,
          ...body
        }),
      ...options
    });
  },

  useRemoveFamilyMember: (
    options?: MutationCallbacks<
      RemoveFamilyMemberResponse,
      { familyId: string; body: RemoveFamilyMemberRequest },
      void
    >
  ) => {
    const removeFamilyMember = useConvexMutation(
      convexApi.families.removeMember
    );

    return useConvexMutationRequest({
      mutation: ({ familyId, body }) =>
        removeFamilyMember({
          familyId,
          ...body
        }),
      ...options
    });
  },

  useDeleteFamily: (
    options?: MutationCallbacks<DeleteFamilyResponse, string, void>
  ) => {
    const deleteFamily = useConvexMutation(convexApi.families.remove);

    return useConvexMutationRequest({
      mutation: (familyId: string) => deleteFamily({ familyId }),
      ...options
    });
  }
};

export const families = hooks;
