import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { MutationCallbacks } from '@/api/common';

import {
  type UpdateVisitMutationVariables,
  type VisitOptimisticContext,
  onErrorVisit,
  onMutateBatchSyncVisits,
  onMutateCreateVisit,
  onMutateDeleteVisit,
  onMutateUpdateVisit,
  onSettledSyncVisitInvoices,
  onSettledVisit,
  seedInvoiceCachesFromSyncedVisits
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  AddToothTreatmentRequest,
  BatchSyncRequest,
  BatchSyncResponse,
  CreateVisitRequest,
  GetVisitsByDateParams,
  GetVisitsByDateRangeParams,
  GetVisitsQueryParams,
  SyncVisitInvoicesRequest,
  ToothTreatmentResponse,
  UpdateToothTreatmentRequest,
  VisitResponse,
  VisitsQueryOptions
} from './types';

type DeleteVisitVariables = {
  visitId: string;
  patientId: string;
};

type AddToothTreatmentVariables = {
  visitId: string;
  body: AddToothTreatmentRequest;
  patientId: string;
};

type UpdateToothTreatmentVariables = {
  visitId: string;
  toothTreatmentId: string;
  body: UpdateToothTreatmentRequest;
  patientId: string;
};

type RemoveToothTreatmentVariables = {
  visitId: string;
  toothTreatmentId: string;
  patientId: string;
};

export const hooks = {
  useGetVisits: (
    params: GetVisitsQueryParams,
    options?: VisitsQueryOptions<
      Awaited<ReturnType<typeof functions.getVisits>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getVisits(params),
      enabled: !!params.patientId,
      ...options
    });
  },

  useGetVisitsByDateRange: (
    params: GetVisitsByDateRangeParams,
    options?: VisitsQueryOptions<
      Awaited<ReturnType<typeof functions.getVisitsByDateRange>>
    >
  ) => {
    return useQuery({
      queryKey: keys.byDateRangeParams(params),
      queryFn: () => functions.getVisitsByDateRange(params),
      enabled: !!params.start && !!params.end,
      ...options
    });
  },

  useGetVisitsByDate: (
    params: GetVisitsByDateParams,
    options?: VisitsQueryOptions<
      Awaited<ReturnType<typeof functions.getVisitsByDate>>
    >
  ) => {
    return useQuery({
      queryKey: keys.byDateParams(params),
      queryFn: () => functions.getVisitsByDate(params),
      enabled: !!params.date,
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

  useCreateVisit: (
    options?: MutationCallbacks<
      VisitResponse,
      CreateVisitRequest,
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      VisitResponse,
      Error,
      CreateVisitRequest,
      VisitOptimisticContext
    >({
      mutationKey: keys.create,
      mutationFn: functions.createVisit,
      onMutate: async (variables) => {
        const context = await onMutateCreateVisit(queryClient, variables);
        await options?.onMutate?.(variables);
        return context;
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorVisit(queryClient, variables.patientId, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context);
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
    return useMutation<
      VisitResponse,
      Error,
      UpdateVisitMutationVariables,
      VisitOptimisticContext
    >({
      mutationKey: keys.update,
      mutationFn: ({ visitId, body }) => functions.updateVisit(visitId, body),
      onMutate: async (variables) => {
        const context = await onMutateUpdateVisit(queryClient, variables);
        await options?.onMutate?.(variables);
        return context;
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorVisit(queryClient, variables.patientId, variables.visitId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(queryClient, variables.patientId, variables.visitId);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeleteVisit: (
    options?: MutationCallbacks<unknown, DeleteVisitVariables, VisitOptimisticContext>
  ) => {
    const queryClient = useQueryClient();
    return useMutation<unknown, Error, DeleteVisitVariables, VisitOptimisticContext>({
      mutationKey: keys.delete,
      mutationFn: ({ visitId }) => functions.deleteVisit(visitId),
      onMutate: async (variables) => {
        const context = await onMutateDeleteVisit(queryClient, variables);
        await options?.onMutate?.(variables);
        return context;
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorVisit(queryClient, variables.patientId, variables.visitId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(queryClient, variables.patientId, variables.visitId);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useAddToothTreatment: (
    options?: MutationCallbacks<
      ToothTreatmentResponse,
      AddToothTreatmentVariables,
      undefined
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.addToothTreatment,
      mutationFn: ({ visitId, body }: AddToothTreatmentVariables) =>
        functions.addToothTreatment(visitId, body),
      onMutate: options?.onMutate,
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(
          data as unknown as ToothTreatmentResponse,
          variables,
          context
        );
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(queryClient, variables.patientId, variables.visitId);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdateToothTreatment: (
    options?: MutationCallbacks<
      unknown,
      UpdateToothTreatmentVariables,
      undefined
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.updateToothTreatment,
      mutationFn: ({
        visitId,
        toothTreatmentId,
        body
      }: UpdateToothTreatmentVariables) =>
        functions.updateToothTreatment(visitId, toothTreatmentId, body),
      onMutate: options?.onMutate,
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(queryClient, variables.patientId, variables.visitId);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useRemoveToothTreatment: (
    options?: MutationCallbacks<
      unknown,
      RemoveToothTreatmentVariables,
      undefined
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.removeToothTreatment,
      mutationFn: ({ visitId, toothTreatmentId }: RemoveToothTreatmentVariables) =>
        functions.removeToothTreatment(visitId, toothTreatmentId),
      onMutate: options?.onMutate,
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledVisit(queryClient, variables.patientId, variables.visitId);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useSyncVisitInvoices: (
    options?: MutationCallbacks<
      Awaited<ReturnType<typeof functions.syncVisitInvoices>>,
      SyncVisitInvoicesRequest,
      undefined
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.syncInvoices,
      mutationFn: functions.syncVisitInvoices,
      onMutate: options?.onMutate,
      onSuccess: (data, variables, context) => {
        seedInvoiceCachesFromSyncedVisits(queryClient, data.data);
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledSyncVisitInvoices(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useBatchSyncVisits: (
    options?: MutationCallbacks<
      BatchSyncResponse,
      BatchSyncRequest,
      VisitOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      BatchSyncResponse,
      Error,
      BatchSyncRequest,
      VisitOptimisticContext
    >({
      mutationKey: keys.batchSync,
      mutationFn: functions.batchSync,
      onMutate: async (variables) => {
        const context = await onMutateBatchSyncVisits(queryClient);
        await options?.onMutate?.(variables);
        return context;
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorVisit(queryClient, variables.patientId, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledSyncVisitInvoices(queryClient, variables.patientId);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  }
};

export const visits = hooks;
