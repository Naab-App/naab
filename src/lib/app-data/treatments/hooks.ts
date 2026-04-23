import { useEffect } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery, useQueryClient } from '@/lib/react-query-compat';
import { useQuery as useConvexQuery } from 'convex/react';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
  onSettledCreateTreatment,
  onSettledTreatment,
  onSuccessCreateTreatment,
  onSuccessUpdateTreatment
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateTreatmentRequest,
  CreateTreatmentResponse,
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams,
  TreatmentsQueryOptions,
  UpdateTreatmentRequest,
  UpdateTreatmentResponse
} from './types';
import {
  toConvexTreatmentListArgs,
  toConvexTreatmentSummaryArgs
} from './requests';

function syncTreatmentListCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  params: GetTreatmentsQueryParams | undefined,
  response: Awaited<ReturnType<typeof functions.getTreatments>>
) {
  queryClient.setQueryData(keys.list(params), response);

  for (const treatment of response.data) {
    queryClient.setQueryData(keys.detail(treatment.id), treatment);
  }
}

function syncTreatmentSummaryCache(
  queryClient: ReturnType<typeof useQueryClient>,
  params: GetTreatmentsSummaryQueryParams | undefined,
  response: Awaited<ReturnType<typeof functions.getTreatmentsSummary>>
) {
  queryClient.setQueryData(keys.summary(params), response);
}

function syncTreatmentDetailCache(
  queryClient: ReturnType<typeof useQueryClient>,
  treatmentId: string,
  response: Awaited<ReturnType<typeof functions.getTreatment>>
) {
  queryClient.setQueryData(keys.detail(treatmentId), response);
}

function resolveTreatmentsEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetTreatments: (
    params?: GetTreatmentsQueryParams,
    options?: TreatmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatments>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { placeholderData, enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveTreatmentsEnabled(convexAuthedQuerySkip, enabled);
    const liveTreatments = useConvexQuery(
      convexApi.treatments.listPage,
      isEnabled ? toConvexTreatmentListArgs(params) : 'skip'
    );

    useEffect(() => {
      if (!liveTreatments) {
        return;
      }

      syncTreatmentListCaches(
        queryClient,
        params,
        liveTreatments as Awaited<ReturnType<typeof functions.getTreatments>>
      );
    }, [liveTreatments, params, queryClient]);

    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getTreatments(params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: isEnabled,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        keys.lists(),
        placeholderData
      ),
      ...queryOptions
    });
  },

  useGetTreatmentsSummary: (
    params?: GetTreatmentsSummaryQueryParams,
    options?: TreatmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentsSummary>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveTreatmentsEnabled(convexAuthedQuerySkip, enabled);
    const liveSummary = useConvexQuery(
      convexApi.treatments.summary,
      isEnabled ? toConvexTreatmentSummaryArgs(params) : 'skip'
    );

    useEffect(() => {
      if (!liveSummary) {
        return;
      }

      syncTreatmentSummaryCache(
        queryClient,
        params,
        liveSummary as Awaited<
          ReturnType<typeof functions.getTreatmentsSummary>
        >
      );
    }, [liveSummary, params, queryClient]);

    return useQuery({
      queryKey: keys.summary(params),
      queryFn: () => functions.getTreatmentsSummary(params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: isEnabled,
      ...queryOptions
    });
  },

  useGetTreatment: (
    treatmentId: string,
    options?: TreatmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatment>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled =
      !!treatmentId &&
      resolveTreatmentsEnabled(convexAuthedQuerySkip, enabled);
    const liveTreatment = useConvexQuery(
      convexApi.treatments.get,
      isEnabled ? { treatmentId } : 'skip'
    );

    useEffect(() => {
      if (!liveTreatment || !treatmentId) {
        return;
      }

      syncTreatmentDetailCache(
        queryClient,
        treatmentId,
        liveTreatment as Awaited<ReturnType<typeof functions.getTreatment>>
      );
    }, [liveTreatment, queryClient, treatmentId]);

    return useQuery({
      queryKey: keys.detail(treatmentId),
      queryFn: () => functions.getTreatment(treatmentId),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: isEnabled,
      ...queryOptions
    });
  },

  useCreateTreatment: (
    options?: MutationCallbacks<
      CreateTreatmentResponse,
      CreateTreatmentRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createTreatment,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledCreateTreatment(queryClient, data?.id);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        onSuccessCreateTreatment(queryClient, data);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useUpdateTreatment: (
    options?: MutationCallbacks<
      UpdateTreatmentResponse,
      { treatmentId: string; body: UpdateTreatmentRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    interface Variables {
      treatmentId: string;
      body: UpdateTreatmentRequest;
    }

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ treatmentId, body }: Variables) =>
        functions.updateTreatment(treatmentId, body),
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledTreatment(queryClient, variables.treatmentId);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        onSuccessUpdateTreatment(queryClient, variables.treatmentId, data);
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  }
};

export const treatments = hooks;
