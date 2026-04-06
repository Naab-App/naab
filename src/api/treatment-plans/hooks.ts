import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import {
  type TreatmentPlanCascadeOptimisticSnapshot,
  applyOptimisticTreatmentPlanCascadeRemoval,
  restoreTreatmentPlanCascadeSnapshots
} from '../invoices/cache-utils';
import { invoicesKeys } from '../invoices/keys';
import { visitsKeys } from '../visits/keys';
import type { VisitListResponse } from '../visits/types';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlanResponse,
  TreatmentPlansListResponse,
  TreatmentPlansQueryOptions,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';

function matchesTreatmentPlanFilters(
  plan: TreatmentPlanResponse,
  filters?: GetTreatmentPlansQueryParams
): boolean {
  if (!filters) {
    return true;
  }

  if (filters.patientId && filters.patientId !== plan.patientId) {
    return false;
  }

  if (filters.search) {
    const searchTerm = filters.search.trim().toLowerCase();
    if (
      searchTerm.length > 0 &&
      !plan.title.toLowerCase().includes(searchTerm)
    ) {
      return false;
    }
  }

  return true;
}

export type DeleteTreatmentPlanOptimisticContext = {
  previousVisitLists: [readonly unknown[], VisitListResponse | undefined][];
} & TreatmentPlanCascadeOptimisticSnapshot;

function sortTreatmentPlans(
  items: TreatmentPlanResponse[],
  filters?: GetTreatmentPlansQueryParams
): TreatmentPlanResponse[] {
  const sortBy = filters?.sortBy ?? 'createdAt';
  const sortOrder = filters?.sortOrder ?? 'desc';
  const sorted = [...items].sort((a, b) => {
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title);
    }

    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  return sortOrder === 'asc' ? sorted : sorted.reverse();
}

function syncTreatmentPlanLists(
  queryClient: QueryClient,
  plan: TreatmentPlanResponse
): void {
  const listQueries = queryClient.getQueriesData<TreatmentPlansListResponse>({
    queryKey: keys.lists()
  });

  for (const [queryKey, existingData] of listQueries) {
    if (!existingData) {
      continue;
    }

    const filters = (queryKey as readonly unknown[])[2] as
      | GetTreatmentPlansQueryParams
      | undefined;
    const shouldInclude = matchesTreatmentPlanFilters(plan, filters);
    const alreadyExists = existingData.data.some((item) => item.id === plan.id);
    const data = existingData.data.filter((item) => item.id !== plan.id);

    const nextData = shouldInclude
      ? sortTreatmentPlans([...data, plan], filters)
      : data;
    const totalDelta =
      shouldInclude && !alreadyExists
        ? 1
        : !shouldInclude && alreadyExists
          ? -1
          : 0;

    queryClient.setQueryData<TreatmentPlansListResponse>(queryKey, {
      ...existingData,
      data: nextData,
      meta: {
        ...existingData.meta,
        total: Math.max(0, existingData.meta.total + totalDelta)
      }
    });
  }
}

export const hooks = {
  useGetTreatmentPlans: (
    filters?: GetTreatmentPlansQueryParams,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlans>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(filters),
      queryFn: () => functions.getTreatmentPlans(filters),
      ...options
    });
  },

  useGetTreatmentPlan: (
    treatmentPlanId: string,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlan>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(treatmentPlanId),
      queryFn: () => functions.getTreatmentPlan(treatmentPlanId),
      enabled: !!treatmentPlanId,
      ...options
    });
  },

  useCreateTreatmentPlan: (
    options?: MutationCallbacks<
      CreateTreatmentPlanResponse,
      CreateTreatmentPlanRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateTreatmentPlanResponse,
      Error,
      CreateTreatmentPlanRequest,
      void
    >({
      mutationKey: keys.create,
      mutationFn: functions.createTreatmentPlan,
      onMutate: async (variables) => {
        await options?.onMutate?.(variables);

        return undefined;
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData<TreatmentPlanResponse>(
          keys.detail(data.id),
          data
        );
        syncTreatmentPlanLists(queryClient, data);
        queryClient.invalidateQueries({ queryKey: visitsKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateTreatmentPlan: (
    options?: MutationCallbacks<
      UpdateTreatmentPlanResponse,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UpdateTreatmentPlanResponse,
      Error,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      void
    >({
      mutationKey: keys.update,
      mutationFn: ({ treatmentPlanId, body }) =>
        functions.updateTreatmentPlan(treatmentPlanId, body),
      onMutate: async (variables) => {
        await options?.onMutate?.(variables);

        return undefined;
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        queryClient.invalidateQueries({
          queryKey: keys.detail(variables.treatmentPlanId)
        });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        queryClient.setQueryData<TreatmentPlanResponse>(
          keys.detail(variables.treatmentPlanId),
          data
        );
        syncTreatmentPlanLists(queryClient, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteTreatmentPlan: (
    options?: MutationCallbacks<
      void,
      string,
      DeleteTreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      string,
      DeleteTreatmentPlanOptimisticContext
    >({
      mutationKey: keys.delete,
      mutationFn: async (treatmentPlanId) => {
        await functions.deleteTreatmentPlan(treatmentPlanId);
      },
      onMutate: async (treatmentPlanId) => {
        await queryClient.cancelQueries({
          queryKey: visitsKeys.lists(),
          exact: false
        });
        const visitListQueries = queryClient.getQueriesData<VisitListResponse>({
          queryKey: visitsKeys.lists()
        });
        const previousVisitLists = visitListQueries.map(
          ([key, data]) =>
            [key, data] as [readonly unknown[], VisitListResponse | undefined]
        );
        const cascade = await applyOptimisticTreatmentPlanCascadeRemoval(
          queryClient,
          treatmentPlanId,
          visitListQueries as [
            readonly unknown[],
            VisitListResponse | undefined
          ][]
        );
        await options?.onMutate?.(treatmentPlanId);

        return { previousVisitLists, ...cascade };
      },
      onError: (error, treatmentPlanId, context) => {
        if (context) {
          for (const [key, data] of context.previousVisitLists) {
            queryClient.setQueryData(key, data);
          }
          restoreTreatmentPlanCascadeSnapshots(queryClient, context);
        }
        options?.onError?.(error, treatmentPlanId, context);
      },
      onSettled: (data, error, treatmentPlanId, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        queryClient.removeQueries({ queryKey: keys.detail(treatmentPlanId) });
        queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
        options?.onSettled?.(data, error, treatmentPlanId, context);
      },
      onSuccess: (data, treatmentPlanId, context) => {
        options?.onSuccess?.(data, treatmentPlanId, context);
      }
    });
  }
};

export const treatmentPlans = hooks;
