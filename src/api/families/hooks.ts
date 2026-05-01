import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type {
  IdBodyMutationVariables,
  MutationCallbacks
} from '../common/types';
import {
  type FamilyOptimisticContext,
  onErrorFamily,
  onMutateCreateFamily,
  onMutateDeleteFamily,
  onMutateManageMembers,
  onMutateUpdateFamily,
  onSettledFamily,
  setFamilyCreatedFromResponse,
  setFamilyFromResponse
} from './cache-utils';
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

type UpdateFamilyVariables = IdBodyMutationVariables<
  'familyId',
  UpdateFamilyRequest
>;

type ManageFamilyMembersVariables = IdBodyMutationVariables<
  'familyId',
  ManageFamilyMembersRequest
>;

export const hooks = {
  useGetFamilies: (
    params?: GetFamiliesQueryParams,
    options?: FamiliesQueryOptions<FamilyListResponse>
  ) => {
    const queryClient = useQueryClient();
    const { placeholderData, ...queryOptions } = options ?? {};

    return useQuery({
      queryKey: familiesKeys.list(params),
      queryFn: () => functions.getFamilies(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        familiesKeys.lists(),
        placeholderData
      ),
      ...queryOptions
    });
  },

  useGetFamily: (
    familyId: string,
    options?: FamiliesQueryOptions<FamilyResponse>
  ) => {
    return useQuery({
      queryKey: familiesKeys.detail(familyId),
      queryFn: () => functions.getFamily(familyId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: !!familyId,
      ...options
    });
  },

  useCreateFamily: (
    options?: MutationCallbacks<
      FamilyResponse,
      CreateFamilyRequest,
      FamilyOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: familiesKeys.create,
      mutationFn: functions.createFamily,
      onMutate: async (variables) => {
        const context = await onMutateCreateFamily(queryClient, variables);
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorFamily(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        if (context?.tempId) {
          setFamilyCreatedFromResponse(queryClient, context.tempId, data);
        }
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateFamily: (
    options?: MutationCallbacks<
      FamilyResponse,
      UpdateFamilyVariables,
      FamilyOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: familiesKeys.update,
      mutationFn: ({ familyId, body }: UpdateFamilyVariables) =>
        functions.updateFamily(familyId, body),
      onMutate: async (variables: UpdateFamilyVariables) => {
        const context = await onMutateUpdateFamily(
          queryClient,
          variables.familyId,
          variables.body
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorFamily(queryClient, variables.familyId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setFamilyFromResponse(queryClient, variables.familyId, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteFamily: (
    options?: MutationCallbacks<unknown, string, FamilyOptimisticContext>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: familiesKeys.delete,
      mutationFn: async (familyId: string) => {
        await functions.deleteFamily(familyId);
      },
      onMutate: async (familyId) => {
        const context = await onMutateDeleteFamily(queryClient, familyId);
        await options?.onMutate?.(familyId);

        return context;
      },
      onError: (error, familyId, context) => {
        onErrorFamily(queryClient, familyId, context);
        options?.onError?.(error, familyId, context);
      },
      onSettled: (data, error, familyId, context) => {
        onSettledFamily(queryClient, familyId, error);
        if (familyId) {
          queryClient.removeQueries({
            queryKey: familiesKeys.detail(familyId)
          });
        }
        options?.onSettled?.(data, error, familyId, context);
      },
      onSuccess: (data, familyId, context) => {
        options?.onSuccess?.(data, familyId, context);
      }
    });
  },

  useManageFamilyMembers: (
    options?: MutationCallbacks<
      FamilyResponse,
      ManageFamilyMembersVariables,
      FamilyOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: familiesKeys.manageMembers,
      mutationFn: ({ familyId, body }: ManageFamilyMembersVariables) =>
        functions.manageFamilyMembers(familyId, body),
      onMutate: async (variables: ManageFamilyMembersVariables) => {
        const context = await onMutateManageMembers(
          queryClient,
          variables.familyId,
          variables.body
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorFamily(queryClient, variables.familyId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setFamilyFromResponse(queryClient, variables.familyId, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
