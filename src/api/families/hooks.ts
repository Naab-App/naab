import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { onSettledFamily } from './cache-utils';
import { familiesKeys } from './keys';
import { functions } from './requests';
import type {
  CreateFamilyRequest,
  FamiliesQueryOptions,
  FamilyListResponse,
  FamilyResponse,
  GetFamiliesQueryParams,
  ManageFamilyMembersRequest,
  UpdateFamilyRequest
} from './types';

export const hooks = {
  useGetFamilies: (
    params?: GetFamiliesQueryParams,
    options?: FamiliesQueryOptions<FamilyListResponse>
  ) => {
    return useQuery({
      queryKey: familiesKeys.list(params),
      queryFn: () => functions.getFamilies(params),
      ...options
    });
  },

  useGetFamily: (
    familyId: string,
    options?: FamiliesQueryOptions<FamilyResponse>
  ) => {
    return useQuery({
      queryKey: familiesKeys.detail(familyId),
      queryFn: () => functions.getFamily(familyId),
      enabled: !!familyId,
      ...options
    });
  },

  useCreateFamily: (
    options?: UseMutationOptions<FamilyResponse, Error, CreateFamilyRequest>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: familiesKeys.create,
      mutationFn: functions.createFamily,
      ...options,
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledFamily(queryClient);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  },

  useUpdateFamily: (
    options?: UseMutationOptions<
      FamilyResponse,
      Error,
      { familyId: string; body: UpdateFamilyRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: familiesKeys.update,
      mutationFn: ({ familyId, body }) =>
        functions.updateFamily(familyId, body),
      ...options,
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledFamily(queryClient, variables?.familyId);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  },

  useDeleteFamily: (options?: UseMutationOptions<unknown, Error, string>) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: familiesKeys.delete,
      mutationFn: async (familyId: string) => {
        await functions.deleteFamily(familyId);
      },
      ...options,
      onSettled: (data, error, familyId, context, mutationContext) => {
        onSettledFamily(queryClient);
        if (familyId) {
          queryClient.removeQueries({
            queryKey: familiesKeys.detail(familyId)
          });
        }
        options?.onSettled?.(data, error, familyId, context, mutationContext);
      }
    });
  },

  useManageFamilyMembers: (
    options?: UseMutationOptions<
      FamilyResponse,
      Error,
      { familyId: string; body: ManageFamilyMembersRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: familiesKeys.manageMembers,
      mutationFn: ({ familyId, body }) =>
        functions.manageFamilyMembers(familyId, body),
      ...options,
      onSettled: (data, error, variables, context, mutationContext) => {
        onSettledFamily(queryClient, variables?.familyId);
        options?.onSettled?.(data, error, variables, context, mutationContext);
      }
    });
  }
};
