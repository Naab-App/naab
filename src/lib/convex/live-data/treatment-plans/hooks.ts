import { useMutation, useQueryClient } from '@/lib/convex/live-state';
import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery as useConvexQuery } from 'convex/react';
import type { MutationCallbacks } from '../common/types';
import { invalidateSalesRelatedStats } from '../dashboard/cache-utils';
import { invoicesKeys } from '../invoices/keys';
import { treasuryKeys } from '../treasury/keys';
import { visitsKeys } from '../visits/keys';
import {
  type CreateTreatmentPlanMutationVariables,
  setCreatedTreatmentPlanFromResponse,
  setUpdatedTreatmentPlanFromResponse
} from './cache-utils';

import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlansQueryOptions,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from '../common/api-types';

function useActiveClinicId() {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinicId = useConvexQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  return {
    activeClinicId: activeClinicId?.id ?? null,
    isLoading: !convexAuthedQuerySkip && activeClinicId === undefined,
    shouldSkip: convexAuthedQuerySkip
  };
}

export const hooks = {
  useGetTreatmentPlans: (
    filters?: GetTreatmentPlansQueryParams,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlans>>
    >
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getTreatmentPlans>> | undefined
    >(undefined);
    const enabled = options?.enabled ?? true;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinicId.shouldSkip ||
        !activeClinicId.activeClinicId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinicId.activeClinicId,
        patientId: filters?.patientId,
        search: filters?.search,
        page: filters?.page,
        limit: filters?.limit,
        sortBy: filters?.sortBy,
        sortOrder: filters?.sortOrder
      };
    }, [
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
      enabled,
      filters?.limit,
      filters?.page,
      filters?.patientId,
      filters?.search,
      filters?.sortBy,
      filters?.sortOrder
    ]);
    const query = useConvexQuery(
      convexApi.treatmentPlans.listDetailed,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getTreatmentPlans>
      >;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getTreatmentPlans>>)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinicId.isLoading ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getTreatmentPlans(filters)
      })
    };
  },

  useGetTreatmentPlan: (
    treatmentPlanId: string,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlan>>
    >
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getTreatmentPlan>> | undefined
    >(undefined);
    const enabled = (options?.enabled ?? true) && !!treatmentPlanId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinicId.shouldSkip ||
        !activeClinicId.activeClinicId ||
        !treatmentPlanId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinicId.activeClinicId,
        treatmentPlanId
      };
    }, [
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
      enabled,
      treatmentPlanId
    ]);
    const query = useConvexQuery(
      convexApi.treatmentPlans.getDetailed,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getTreatmentPlan>
      >;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getTreatmentPlan>>)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinicId.isLoading ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getTreatmentPlan(treatmentPlanId)
      })
    };
  },

  useCreateTreatmentPlan: (
    options?: MutationCallbacks<
      CreateTreatmentPlanResponse,
      CreateTreatmentPlanMutationVariables,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateTreatmentPlanResponse,
      Error,
      CreateTreatmentPlanMutationVariables,
      void
    >({
      mutationKey: keys.create,
      mutationFn: ({ clientTempId: _clientTempId, ...body }) =>
        functions.createTreatmentPlan(body),
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        void queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        setCreatedTreatmentPlanFromResponse(queryClient, data, variables);
        void queryClient.invalidateQueries({ queryKey: visitsKeys.all });
        options?.onSuccess?.(data, variables, undefined);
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
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        void queryClient.invalidateQueries({ queryKey: keys.lists() });
        void queryClient.invalidateQueries({
          queryKey: keys.detail(variables.treatmentPlanId)
        });
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        setUpdatedTreatmentPlanFromResponse(queryClient, data);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useDeleteTreatmentPlan: (options?: MutationCallbacks<void, string, void>) => {
    const queryClient = useQueryClient();

    return useMutation<void, Error, string, void>({
      mutationKey: keys.delete,
      mutationFn: async (treatmentPlanId) => {
        await functions.deleteTreatmentPlan(treatmentPlanId);
      },
      onError: (error, treatmentPlanId) => {
        options?.onError?.(error, treatmentPlanId, undefined);
      },
      onSettled: (data, error, treatmentPlanId) => {
        void queryClient.invalidateQueries({ queryKey: keys.lists() });
        queryClient.removeQueries({ queryKey: keys.detail(treatmentPlanId) });
        void queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
        void queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
        invalidateSalesRelatedStats(queryClient);
        void queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
        options?.onSettled?.(data, error, treatmentPlanId, undefined);
      },
      onSuccess: (data, treatmentPlanId) => {
        options?.onSuccess?.(data, treatmentPlanId, undefined);
      }
    });
  }
};

export const treatmentPlans = hooks;
