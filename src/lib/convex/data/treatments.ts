import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation } from '@/lib/convex/mutation-state';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  functions,
  toConvexTreatmentListArgs,
  toConvexTreatmentSummaryArgs
} from '@/lib/convex/data/requests/treatments';
import type {
  CreateTreatmentRequest,
  CreateTreatmentResponse,
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams,
  TreatmentsQueryOptions,
  UpdateTreatmentRequest,
  UpdateTreatmentResponse
} from '@/lib/convex/api';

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
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getTreatments>> | undefined
    >(undefined);
    const { placeholderData, enabled, ...restOptions } = options ?? {};
    const isEnabled = resolveTreatmentsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled) {
        return 'skip' as const;
      }

      return toConvexTreatmentListArgs(params);
    }, [isEnabled, params]);
    const query = useConvexQuery(convexApi.treatments.listPage, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getTreatments>
      >;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getTreatments>>)
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getTreatments(params)
      }),
      ...restOptions
    };
  },

  useGetTreatmentsSummary: (
    params?: GetTreatmentsSummaryQueryParams,
    options?: TreatmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentsSummary>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getTreatmentsSummary>> | undefined
    >(undefined);
    const { enabled, placeholderData, ...restOptions } = options ?? {};
    const isEnabled = resolveTreatmentsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled) {
        return 'skip' as const;
      }

      return toConvexTreatmentSummaryArgs(params);
    }, [isEnabled, params]);
    const query = useConvexQuery(convexApi.treatments.summary, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getTreatmentsSummary>
      >;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getTreatmentsSummary>>)
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getTreatmentsSummary(params)
      }),
      ...restOptions
    };
  },

  useGetTreatment: (
    treatmentId: string,
    options?: TreatmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatment>>
    >
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getTreatment>> | undefined
    >(undefined);
    const { enabled, placeholderData, ...restOptions } = options ?? {};
    const isEnabled =
      !!treatmentId && resolveTreatmentsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled || !treatmentId) {
        return 'skip' as const;
      }

      return { treatmentId };
    }, [isEnabled, treatmentId]);
    const query = useConvexQuery(convexApi.treatments.get, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getTreatment>
      >;
    }

    const shouldUsePlaceholder = placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getTreatment>>)
        : shouldUsePlaceholder && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getTreatment(treatmentId)
      }),
      ...restOptions
    };
  },

  useCreateTreatment: (
    options?: MutationCallbacks<
      CreateTreatmentResponse,
      CreateTreatmentRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: ['treatments', 'create'] as const,
      mutationFn: functions.createTreatment,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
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
    interface Variables {
      treatmentId: string;
      body: UpdateTreatmentRequest;
    }

    return useMutation({
      mutationKey: ['treatments', 'update'] as const,
      mutationFn: ({ treatmentId, body }: Variables) =>
        functions.updateTreatment(treatmentId, body),
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  }
};

export const treatments = hooks;
