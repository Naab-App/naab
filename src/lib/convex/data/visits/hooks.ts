import { api as convexApi } from '@/lib/convex/api';
import {
  type MutationCallbacks,
  withMutationCallbacks
} from '@/lib/convex/data/mutation-callbacks';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import { functions as visitFunctions } from '@/lib/convex/data/visits/requests';
import type {
  AddToothTreatmentRequest,
  AddToothTreatmentResponse,
  BatchSyncDentistContext,
  BatchSyncRequest,
  BatchSyncResponse,
  CreateVisitRequest,
  CreateVisitResponse,
  DeleteVisitResponse,
  GetVisitsQueryParams,
  PatientPunctualityResponse,
  RemoveToothTreatmentResponse,
  SyncVisitInvoicesRequest,
  SyncVisitInvoicesResponse,
  ToothHistoryResponse,
  UpdateToothTreatmentRequest,
  UpdateToothTreatmentResponse,
  UpdateVisitMutationVariables,
  UpdateVisitRequest,
  UpdateVisitResponse,
  VisitListResponse,
  VisitResponse,
  VisitsQueryOptions
} from '@/lib/convex/data/visits/types';
import {
  useAsyncRequest,
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

function parseOptionalTimestamp(value: string | null | undefined) {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }

  return Date.parse(value);
}

function toConvexVisitStatus(status: UpdateVisitRequest['status']) {
  switch (status) {
    case 'draft':
    case 'scheduled':
    case 'completed':
    case 'cancelled':
    case 'no_show':
      return status;
    default:
      return undefined;
  }
}

function toCreateVisitArgs(body: CreateVisitRequest) {
  const {
    treatmentPriceOverrides: _treatmentPriceOverrides,
    scheduledAt,
    endTime,
    treatmentPlanId,
    ...rest
  } = body;

  return {
    ...rest,
    treatmentPlanId: treatmentPlanId ?? undefined,
    scheduledAt: parseOptionalTimestamp(scheduledAt),
    endTime: parseOptionalTimestamp(endTime)
  };
}

function toUpdateVisitArgs(visitId: string, body: UpdateVisitRequest) {
  const {
    treatmentPriceOverrides: _treatmentPriceOverrides,
    scheduledAt,
    endTime,
    patientArrivedAt,
    status,
    ...rest
  } = body;

  return {
    visitId,
    ...rest,
    status: toConvexVisitStatus(status),
    scheduledAt: parseOptionalTimestamp(scheduledAt),
    endTime: parseOptionalTimestamp(endTime),
    patientArrivedAt: parseOptionalTimestamp(patientArrivedAt)
  };
}

export const hooks = {
  useGetVisits: (
    params?: GetVisitsQueryParams,
    options?: VisitsQueryOptions
  ) => {
    const query = useQuery({
      ...visitQueries.list(params, options?.enabled)
    }) as ReturnType<typeof useQuery> & {
      data: VisitListResponse | undefined;
    };

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetVisit: (visitId: string, options?: VisitsQueryOptions) => {
    const isEnabled = !!visitId && (options?.enabled ?? true);
    const query = useQuery({
      ...visitQueries.detail(visitId, isEnabled)
    }) as ReturnType<typeof useQuery> & {
      data: VisitResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetToothHistory: (patientId: string, options?: VisitsQueryOptions) => {
    const isEnabled = !!patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...visitQueries.toothHistory(patientId, isEnabled)
    }) as ReturnType<typeof useQuery> & {
      data: ToothHistoryResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetPatientPunctuality: (
    patientId: string,
    options?: VisitsQueryOptions
  ) => {
    const isEnabled = !!patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...visitQueries.punctuality(patientId, isEnabled)
    }) as ReturnType<typeof useQuery> & {
      data: PatientPunctualityResponse | undefined;
    };

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useCreateVisit: (
    options?: MutationCallbacks<CreateVisitResponse, CreateVisitRequest, void>
  ) => {
    const createVisit = useConvexMutation(convexApi.visits.create);

    return useConvexMutationRequest({
      mutation: (body: CreateVisitRequest) =>
        createVisit(toCreateVisitArgs(body)),
      ...options
    });
  },

  useUpdateVisit: (
    options?: MutationCallbacks<
      UpdateVisitResponse,
      UpdateVisitMutationVariables,
      void
    >
  ) => {
    const updateVisit = useConvexMutation(convexApi.visits.update);

    return useConvexMutationRequest({
      mutation: ({ visitId, body }: UpdateVisitMutationVariables) =>
        updateVisit(toUpdateVisitArgs(visitId, body)),
      ...options
    });
  },

  useDeleteVisit: (
    options?: MutationCallbacks<
      DeleteVisitResponse,
      { visitId: string; patientId: string },
      void
    >
  ) => {
    const deleteVisit = useConvexMutation(convexApi.visits.remove);

    return useConvexMutationRequest({
      mutation: ({ visitId }: { visitId: string; patientId: string }) =>
        deleteVisit({ visitId }),
      ...options
    });
  },

  useAddToothTreatment: (
    options?: MutationCallbacks<
      AddToothTreatmentResponse,
      { visitId: string; body: AddToothTreatmentRequest; patientId: string }
    >
  ) => {
    const addToothTreatment = useConvexMutation(
      convexApi.visits.addToothTreatment
    );

    return useConvexMutationRequest({
      mutation: ({ visitId, body }) =>
        addToothTreatment({
          visitId,
          ...body,
          priceOverride: body.priceOverride ?? undefined
        }),
      ...options
    });
  },

  useUpdateToothTreatment: (
    options?: MutationCallbacks<
      UpdateToothTreatmentResponse,
      {
        visitId: string;
        toothTreatmentId: string;
        body: UpdateToothTreatmentRequest;
        patientId: string;
      }
    >
  ) => {
    const updateToothTreatment = useConvexMutation(
      convexApi.visits.updateToothTreatment
    );

    return useConvexMutationRequest({
      mutation: ({ toothTreatmentId, body }) =>
        updateToothTreatment({
          visitToothTreatmentId: toothTreatmentId,
          ...body
        }),
      ...options
    });
  },

  useRemoveToothTreatment: (
    options?: MutationCallbacks<
      RemoveToothTreatmentResponse,
      { visitId: string; toothTreatmentId: string; patientId: string }
    >
  ) => {
    const removeToothTreatment = useConvexMutation(
      convexApi.visits.removeToothTreatment
    );

    return useConvexMutationRequest({
      mutation: ({ toothTreatmentId }) =>
        removeToothTreatment({ visitToothTreatmentId: toothTreatmentId }),
      ...options
    });
  },

  useSyncVisitInvoices: (
    options?: MutationCallbacks<
      SyncVisitInvoicesResponse,
      SyncVisitInvoicesRequest
    >
  ) =>
    useAsyncRequest(
      withMutationCallbacks(visitFunctions.syncVisitInvoices, options)
    ),

  useBatchSyncVisits: (
    options?: MutationCallbacks<
      BatchSyncResponse,
      BatchSyncRequest & { dentistContext?: BatchSyncDentistContext | null },
      void
    >
  ) => {
    const batchSyncVisits = useConvexMutation(convexApi.visits.batchSync);

    return useConvexMutationRequest({
      mutation: ({
        dentistContext: _dentistContext,
        preAppliedPatientPriceDelta: _preAppliedPatientPriceDelta,
        ...request
      }: BatchSyncRequest & {
        dentistContext?: BatchSyncDentistContext | null;
      }) => batchSyncVisits(request as Parameters<typeof batchSyncVisits>[0]),
      ...options
    });
  }
};

export const visits = hooks;
