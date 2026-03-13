import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import { dashboardKeys } from '../dashboard/keys';
import { stockKeys } from '../stock/keys';
import {
  type BatchSyncDentistContext,
  type BatchSyncOptimisticContext,
  type UpdateVisitMutationVariables,
  type VisitAttendanceMutationVariables,
  type VisitOptimisticContext,
  invalidateVisitDomain,
  onErrorBatchSyncWithKpi,
  onErrorVisit,
  onMutateBatchSyncVisitsWithKpi,
  onMutateCreateVisit,
  onMutateDeleteVisit,
  onMutateUpdateVisit,
  onSettledSyncVisitInvoices,
  onSettledVisit,
  seedInvoiceCachesFromSyncedVisits,
  setVisitCreatedFromResponse,
  setVisitFromResponse,
  setVisitListDataFromBatchSync
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  AddToothTreatmentRequest,
  BatchSyncRequest,
  BatchSyncResponse,
  CreateVisitRequest,
  SyncVisitInvoicesRequest,
  ToothTreatmentResponse,
  UpdateToothTreatmentRequest,
  VisitListFilters,
  VisitResponse,
  VisitsQueryOptions
} from './types';

export const hooks = {
  useGetVisits: (
    filters: VisitListFilters,
    options?: VisitsQueryOptions<
      Awaited<ReturnType<typeof functions.getVisits>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(filters),
      queryFn: () => functions.getVisits(filters),
      ...options
    });
  },

  useGetVisit: (
    visitId: string,
    options?: VisitsQueryOptions<Awaited<ReturnType<typeof functions.getVisit>>>
  ) => {
    return useQuery({
      queryKey: keys.detail(visitId),
      queryFn: () => functions.getVisit(visitId),
      enabled: !!visitId,
      ...options
    });
  },

  useGetToothHistory: (
    patientId: string,
    options?: VisitsQueryOptions<
      Awaited<ReturnType<typeof functions.getToothHistory>>
    >
  ) => {
    return useQuery({
      queryKey: keys.toothHistoryByPatient(patientId),
      queryFn: () => functions.getToothHistory(patientId),
      enabled: !!patientId,
      ...options
    });
  },

  useGetPatientPunctuality: (
    patientId: string,
    options?: VisitsQueryOptions<
      Awaited<ReturnType<typeof functions.getPatientPunctuality>>
    >
  ) => {
    return useQuery({
      queryKey: keys.punctualityByPatient(patientId),
      queryFn: () => functions.getPatientPunctuality(patientId),
      enabled: !!patientId,
      ...options
    });
  },

  useCreateVisit: (
    options?: MutationCallbacks<
      VisitResponse,
      CreateVisitRequest,
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createVisit,
      onMutate: async (variables) => {
        const context = await onMutateCreateVisit(queryClient, variables);
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorVisit(queryClient, variables.patientId, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(queryClient, variables.patientId, undefined, error);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        if (context?.tempVisitId) {
          setVisitCreatedFromResponse(
            queryClient,
            context.tempVisitId,
            data,
            variables.patientId
          );
        }
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateVisit: (
    options?: MutationCallbacks<
      VisitResponse,
      UpdateVisitMutationVariables,
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ visitId, body }: UpdateVisitMutationVariables) =>
        functions.updateVisit(visitId, body),
      onMutate: async (variables) => {
        const context = await onMutateUpdateVisit(queryClient, variables);
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          context
        );
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          error
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setVisitFromResponse(queryClient, variables.visitId, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCheckInVisit: (
    options?: MutationCallbacks<
      VisitResponse,
      VisitAttendanceMutationVariables,
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.checkIn,
      mutationFn: ({ visitId }: VisitAttendanceMutationVariables) =>
        functions.checkInVisit(visitId),
      onMutate: async (variables) => {
        const context = await onMutateUpdateVisit(queryClient, {
          visitId: variables.visitId,
          patientId: variables.patientId,
          body: { status: 'in_progress' }
        });
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          context
        );
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          error
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setVisitFromResponse(queryClient, variables.visitId, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useMarkVisitNoShow: (
    options?: MutationCallbacks<
      VisitResponse,
      VisitAttendanceMutationVariables,
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.markNoShow,
      mutationFn: ({ visitId }: VisitAttendanceMutationVariables) =>
        functions.markVisitNoShow(visitId),
      onMutate: async (variables) => {
        const context = await onMutateUpdateVisit(queryClient, {
          visitId: variables.visitId,
          patientId: variables.patientId,
          body: { status: 'no_show' }
        });
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          context
        );
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          error
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setVisitFromResponse(queryClient, variables.visitId, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteVisit: (
    options?: MutationCallbacks<
      unknown,
      { visitId: string; patientId: string },
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: ({ visitId }: { visitId: string; patientId: string }) =>
        functions.deleteVisit(visitId),
      onMutate: async (variables) => {
        const context = await onMutateDeleteVisit(queryClient, variables);
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          context
        );
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(
          queryClient,
          variables.patientId,
          variables.visitId,
          error
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAddToothTreatment: (
    options?: MutationCallbacks<
      ToothTreatmentResponse,
      { visitId: string; body: AddToothTreatmentRequest; patientId: string }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.addToothTreatment,
      mutationFn: ({
        visitId,
        body
      }: {
        visitId: string;
        body: AddToothTreatmentRequest;
        patientId: string;
      }) => functions.addToothTreatment(visitId, body),
      onSettled: (data, error, variables, context) => {
        invalidateVisitDomain(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSettled?.(
          data as ToothTreatmentResponse | undefined,
          error,
          variables,
          context
        );
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(
          data as unknown as ToothTreatmentResponse,
          variables,
          context
        );
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useUpdateToothTreatment: (
    options?: MutationCallbacks<
      unknown,
      {
        visitId: string;
        toothTreatmentId: string;
        body: UpdateToothTreatmentRequest;
        patientId: string;
      }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.updateToothTreatment,
      mutationFn: ({
        visitId,
        toothTreatmentId,
        body
      }: {
        visitId: string;
        toothTreatmentId: string;
        body: UpdateToothTreatmentRequest;
        patientId: string;
      }) => functions.updateToothTreatment(visitId, toothTreatmentId, body),
      onSettled: (data, error, variables, context) => {
        invalidateVisitDomain(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useRemoveToothTreatment: (
    options?: MutationCallbacks<
      unknown,
      { visitId: string; toothTreatmentId: string; patientId: string }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.removeToothTreatment,
      mutationFn: ({
        visitId,
        toothTreatmentId
      }: {
        visitId: string;
        toothTreatmentId: string;
        patientId: string;
      }) => functions.removeToothTreatment(visitId, toothTreatmentId),
      onSettled: (data, error, variables, context) => {
        invalidateVisitDomain(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useSyncVisitInvoices: (
    options?: MutationCallbacks<
      Awaited<ReturnType<typeof functions.syncVisitInvoices>>,
      SyncVisitInvoicesRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.syncInvoices,
      mutationFn: functions.syncVisitInvoices,
      onSuccess: (data, variables, context) => {
        seedInvoiceCachesFromSyncedVisits(queryClient, data.data);
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledSyncVisitInvoices(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useBatchSyncVisits: (
    options?: MutationCallbacks<
      BatchSyncResponse,
      BatchSyncRequest & { dentistContext?: BatchSyncDentistContext | null },
      BatchSyncOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.batchSync,
      mutationFn: ({
        dentistContext: _dentistContext,
        ...request
      }: BatchSyncRequest & {
        dentistContext?: BatchSyncDentistContext | null;
      }) => functions.batchSync(request),
      onMutate: async (variables) => {
        const context = await onMutateBatchSyncVisitsWithKpi(
          queryClient,
          variables,
          variables.dentistContext ?? null
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onSuccess: (data, variables, context) => {
        setVisitListDataFromBatchSync(
          queryClient,
          variables.patientId,
          data.data
        );
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledSyncVisitInvoices(queryClient, variables.patientId);

        const ops = variables.operations;
        const hasStockChanges =
          (ops.addStockItems && ops.addStockItems.length > 0) ||
          (ops.removeStockItemIds && ops.removeStockItemIds.length > 0) ||
          (ops.updateStockItems && ops.updateStockItems.length > 0);

        if (hasStockChanges) {
          queryClient.invalidateQueries({ queryKey: stockKeys.lists() });
          queryClient.invalidateQueries({ queryKey: stockKeys.details() });
          queryClient.invalidateQueries({
            queryKey: dashboardKeys.stockOverview()
          });
        }

        options?.onSettled?.(data, error, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorBatchSyncWithKpi(queryClient, variables.patientId, context);
        options?.onError?.(error, variables, context);
      }
    });
  }
};

export const visits = hooks;
