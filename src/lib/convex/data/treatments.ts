import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import type {
  CreateTreatmentRequest,
  CreateTreatmentResponse,
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams,
  TreatmentListResponse,
  TreatmentResponse,
  TreatmentSummaryListResponse,
  TreatmentsQueryOptions,
  UpdateTreatmentRequest,
  UpdateTreatmentResponse
} from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import {
  useMutation as useConvexMutation,
  useQuery as useConvexQuery
} from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  toConvexCreateTreatmentBody,
  toConvexTreatmentListArgs,
  toConvexTreatmentSummaryArgs,
  toConvexUpdateTreatmentBody
} from '@/lib/convex/data/requests/treatments';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useConvexMutationRequest } from '@/lib/convex/use-convex-mutation-request';
import type { FunctionArgs } from 'convex/server';

function resolveTreatmentsEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetTreatments: (
    params?: GetTreatmentsQueryParams,
    options?: TreatmentsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<TreatmentListResponse | undefined>(
      undefined
    );
    const { enabled, staleWhileRevalidate } = options ?? {};
    const isEnabled = resolveTreatmentsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled) {
        return 'skip' as const;
      }

      return toConvexTreatmentListArgs(params);
    }, [isEnabled, params]);
    const query = useConvexQuery(convexApi.treatments.listPage, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as TreatmentListResponse;
    }

    const showLastWhileRevalidating = staleWhileRevalidate === true;
    const data =
      query !== undefined
        ? (query as TreatmentListResponse)
        : showLastWhileRevalidating && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      isLoading
    };
  },

  useGetTreatmentsSummary: (
    params?: GetTreatmentsSummaryQueryParams,
    options?: TreatmentsQueryOptions
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<TreatmentSummaryListResponse | undefined>(
      undefined
    );
    const { enabled, staleWhileRevalidate } = options ?? {};
    const isEnabled = resolveTreatmentsEnabled(convexAuthedQuerySkip, enabled);
    const queryArgs = useMemo(() => {
      if (!isEnabled) {
        return 'skip' as const;
      }

      return toConvexTreatmentSummaryArgs(params);
    }, [isEnabled, params]);
    const query = useConvexQuery(convexApi.treatments.summary, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as TreatmentSummaryListResponse;
    }

    const showLastWhileRevalidating = staleWhileRevalidate === true;
    const data =
      query !== undefined
        ? (query as TreatmentSummaryListResponse)
        : showLastWhileRevalidating && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      isLoading
    };
  },

  useGetTreatment: (treatmentId: string, options?: TreatmentsQueryOptions) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const previousDataRef = useRef<TreatmentResponse | undefined>(undefined);
    const { enabled, staleWhileRevalidate } = options ?? {};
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
      previousDataRef.current = query as TreatmentResponse;
    }

    const showLastWhileRevalidating = staleWhileRevalidate === true;
    const data =
      query !== undefined
        ? (query as TreatmentResponse)
        : showLastWhileRevalidating && !convexAuthedQuerySkip
          ? previousDataRef.current
          : undefined;
    const isLoading =
      isEnabled &&
      (convexAuthedQuerySkip ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      isLoading
    };
  },

  useCreateTreatment: (
    options?: MutationCallbacks<
      CreateTreatmentResponse,
      CreateTreatmentRequest,
      void
    >
  ) => {
    const createTreatment = useConvexMutation(convexApi.treatments.create);

    return useConvexMutationRequest({
      mutation: (body: CreateTreatmentRequest) =>
        createTreatment(
          castConvexArgs<FunctionArgs<typeof convexApi.treatments.create>>({
            ...toConvexCreateTreatmentBody(body)
          })
        ),
      ...options
    });
  },

  useUpdateTreatment: (
    options?: MutationCallbacks<
      UpdateTreatmentResponse,
      { treatmentId: string; body: UpdateTreatmentRequest },
      void
    >
  ) => {
    const updateTreatment = useConvexMutation(convexApi.treatments.update);

    interface Variables {
      treatmentId: string;
      body: UpdateTreatmentRequest;
    }

    return useConvexMutationRequest({
      mutation: ({ treatmentId, body }: Variables) =>
        updateTreatment(
          castConvexArgs<FunctionArgs<typeof convexApi.treatments.update>>({
            treatmentId,
            ...toConvexUpdateTreatmentBody(body)
          })
        ),
      ...options
    });
  }
};

export const treatments = hooks;
