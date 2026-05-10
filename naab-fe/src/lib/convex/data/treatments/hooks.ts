import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as treatmentQueries } from '@/lib/convex/data/treatments/queries';
import type {
  CreateTreatmentRequest,
  CreateTreatmentResponse,
  GetTreatmentListQueryParams,
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams,
  TreatmentsQueryOptions,
  UpdateTreatmentRequest,
  UpdateTreatmentResponse
} from '@/lib/convex/data/treatments/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

export const hooks = {
  useGetTreatment: (treatmentId: string, options?: TreatmentsQueryOptions) => {
    const isEnabled = !!treatmentId && (options?.enabled ?? true);
    const query = useQuery({
      ...treatmentQueries.detail(treatmentId, isEnabled),
      enabled: isEnabled,
      placeholderData:
        options?.staleWhileRevalidate === true ? keepPreviousData : undefined
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetTreatments: (
    params?: GetTreatmentsQueryParams,
    options?: TreatmentsQueryOptions
  ) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...treatmentQueries.list(params, isEnabled),
      enabled: isEnabled,
      placeholderData:
        options?.staleWhileRevalidate === true ? keepPreviousData : undefined
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetTreatmentList: (
    params?: GetTreatmentListQueryParams,
    options?: TreatmentsQueryOptions
  ) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...treatmentQueries.fullList(params, isEnabled),
      enabled: isEnabled,
      placeholderData:
        options?.staleWhileRevalidate === true ? keepPreviousData : undefined
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetTreatmentsSummary: (
    params?: GetTreatmentsSummaryQueryParams,
    options?: TreatmentsQueryOptions
  ) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...treatmentQueries.summary(params, isEnabled),
      enabled: isEnabled,
      placeholderData:
        options?.staleWhileRevalidate === true ? keepPreviousData : undefined
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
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
      mutation: (body: CreateTreatmentRequest) => createTreatment(body),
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

    return useConvexMutationRequest({
      mutation: ({ treatmentId, body }) =>
        updateTreatment({
          treatmentId,
          ...body
        }),
      ...options
    });
  }
};

export const treatments = hooks;
