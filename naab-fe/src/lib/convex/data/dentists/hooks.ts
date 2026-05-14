import { api as convexApi } from '@/lib/convex/api';
import {
  applyOptimisticDentistCreate,
  applyOptimisticDentistPromote,
  applyOptimisticDentistRemove,
  applyOptimisticDentistUpdate,
  refreshDentistDerivedQueriesInBackground,
  replaceOptimisticDentistCreate,
  replaceOptimisticDentistPromote,
  syncDentistCreateToCache,
  syncDentistPromoteToCache,
  syncDentistRemoveToCache,
  syncDentistUpdateToCache
} from '@/lib/convex/data/dentists/optimistics';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import type {
  CreateDentistRequest,
  CreateDentistResponse,
  DeleteDentistResponse,
  DentistsQueryOptions,
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams,
  PromoteMemberRequest,
  PromoteMemberResponse,
  RestoreDentistResponse,
  UpdateDentistRequest,
  UpdateDentistResponse
} from '@/lib/convex/data/dentists/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export const hooks = {
  useGetDentists: (
    params?: GetDentistsQueryParams,
    options?: DentistsQueryOptions
  ) => {
    const query = useQuery({
      ...dentistQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetDentistsSummary: (
    params?: GetDentistsSummaryQueryParams,
    options?: DentistsQueryOptions
  ) => {
    const query = useQuery({
      ...dentistQueries.summary(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetDentist: (dentistId: string, options?: DentistsQueryOptions) => {
    const isEnabled = !!dentistId && (options?.enabled ?? true);
    const query = useQuery({
      ...dentistQueries.detail(dentistId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetDentistSchedule: (
    dentistId: string,
    params?: GetDentistScheduleQueryParams,
    options?: DentistsQueryOptions
  ) => {
    const isEnabled = !!dentistId && (options?.enabled ?? true);
    const query = useQuery({
      ...dentistQueries.schedule({ dentistId, ...params }, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetEligibleMembers: (options?: DentistsQueryOptions) => {
    const query = useQuery({
      ...dentistQueries.eligibleMembers(undefined, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useCreateDentist: (
    options?: MutationCallbacks<
      CreateDentistResponse,
      CreateDentistRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const createDentist = useConvexMutation(convexApi.dentists.create);

    return useConvexMutationRequest({
      mutation: async (body: CreateDentistRequest) => {
        const optimisticDentist = applyOptimisticDentistCreate(
          queryClient,
          body
        );

        try {
          const data = await createDentist(body);
          replaceOptimisticDentistCreate(queryClient, optimisticDentist, data);
          refreshDentistDerivedQueriesInBackground(queryClient);

          return data;
        } catch (error) {
          optimisticDentist.rollback();
          refreshDentistDerivedQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncDentistCreateToCache(queryClient, data);
        refreshDentistDerivedQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateDentist: (
    options?: MutationCallbacks<
      UpdateDentistResponse,
      { dentistId: string; body: UpdateDentistRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateDentist = useConvexMutation(convexApi.dentists.update);

    return useConvexMutationRequest({
      mutation: async ({ dentistId, body }) => {
        const optimisticDentist = applyOptimisticDentistUpdate(
          queryClient,
          dentistId,
          body
        );

        try {
          const data = await updateDentist({
            dentistId,
            ...body
          });
          syncDentistUpdateToCache(queryClient, data);

          return data;
        } catch (error) {
          optimisticDentist.rollback();

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncDentistUpdateToCache(queryClient, data);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteDentist: (
    options?: MutationCallbacks<DeleteDentistResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deleteDentist = useConvexMutation(convexApi.dentists.remove);

    return useConvexMutationRequest({
      mutation: async (dentistId: string) => {
        const optimisticDentist = applyOptimisticDentistRemove(
          queryClient,
          dentistId
        );

        try {
          const data = await deleteDentist({ dentistId });
          syncDentistRemoveToCache(queryClient, data.dentistId);
          refreshDentistDerivedQueriesInBackground(queryClient);

          return data;
        } catch (error) {
          optimisticDentist.rollback();
          refreshDentistDerivedQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncDentistRemoveToCache(queryClient, data.dentistId);
        refreshDentistDerivedQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRestoreDentist: (
    options?: MutationCallbacks<RestoreDentistResponse, string, void>
  ) => {
    const restoreDentist = useConvexMutation(convexApi.dentists.restore);

    return useConvexMutationRequest({
      mutation: (dentistId: string) => restoreDentist({ dentistId }),
      ...options
    });
  },

  usePromoteMember: (
    options?: MutationCallbacks<
      PromoteMemberResponse,
      PromoteMemberRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const promoteMember = useConvexMutation(convexApi.dentists.promoteMember);

    return useConvexMutationRequest({
      mutation: async (body: PromoteMemberRequest) => {
        const optimisticDentist = applyOptimisticDentistPromote(
          queryClient,
          body
        );

        try {
          const data = await promoteMember(body);
          replaceOptimisticDentistPromote(queryClient, optimisticDentist, data);
          refreshDentistDerivedQueriesInBackground(queryClient);

          return data;
        } catch (error) {
          optimisticDentist.rollback();
          refreshDentistDerivedQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncDentistPromoteToCache(queryClient, data);
        refreshDentistDerivedQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const dentists = hooks;
