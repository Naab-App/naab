import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { invoicesKeys } from '@/api/invoices';
import type { InvoiceListResponse } from '@/api/invoices/types';
import { invalidateVisitsAndHistory } from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  AddToothTreatmentRequest,
  CreateVisitRequest,
  GetVisitsQueryParams,
  SyncVisitInvoicesRequest,
  ToothTreatmentResponse,
  UpdateToothTreatmentRequest,
  UpdateVisitRequest,
  VisitResponse,
  VisitsQueryOptions,
} from './types';

interface MutationCallbacks<TData, TVariables> {
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (error: Error, variables: TVariables) => void;
}

export const hooks = {
  useGetVisits: (
    params: GetVisitsQueryParams,
    options?: VisitsQueryOptions<Awaited<ReturnType<typeof functions.getVisits>>>
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getVisits(params),
      enabled: !!params.patientId,
      ...options,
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
      ...options,
    });
  },

  useGetToothHistory: (
    patientId: string,
    options?: VisitsQueryOptions<Awaited<ReturnType<typeof functions.getToothHistory>>>
  ) => {
    return useQuery({
      queryKey: keys.toothHistoryByPatient(patientId),
      queryFn: () => functions.getToothHistory(patientId),
      enabled: !!patientId,
      ...options,
    });
  },

  useCreateVisit: (options?: MutationCallbacks<VisitResponse, CreateVisitRequest>) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createVisit,
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(queryClient, variables.patientId);
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      },
    });
  },

  useUpdateVisit: (
    options?: MutationCallbacks<
      VisitResponse,
      { visitId: string; body: UpdateVisitRequest; patientId: string }
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ visitId, body }: { visitId: string; body: UpdateVisitRequest; patientId: string }) =>
        functions.updateVisit(visitId, body),
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(queryClient, variables.patientId, variables.visitId);
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      },
    });
  },

  useDeleteVisit: (
    options?: MutationCallbacks<unknown, { visitId: string; patientId: string }>
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.delete,
      mutationFn: ({ visitId }: { visitId: string; patientId: string }) => functions.deleteVisit(visitId),
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(queryClient, variables.patientId, variables.visitId);
        queryClient.removeQueries({ queryKey: keys.detail(variables.visitId) });
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      },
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
        body,
      }: {
        visitId: string;
        body: AddToothTreatmentRequest;
        patientId: string;
      }) => functions.addToothTreatment(visitId, body),
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(queryClient, variables.patientId, variables.visitId);
        options?.onSuccess?.(data as unknown as ToothTreatmentResponse, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      },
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
        body,
      }: {
        visitId: string;
        toothTreatmentId: string;
        body: UpdateToothTreatmentRequest;
        patientId: string;
      }) => functions.updateToothTreatment(visitId, toothTreatmentId, body),
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(queryClient, variables.patientId, variables.visitId);
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      },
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
        toothTreatmentId,
      }: {
        visitId: string;
        toothTreatmentId: string;
        patientId: string;
      }) => functions.removeToothTreatment(visitId, toothTreatmentId),
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(queryClient, variables.patientId, variables.visitId);
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      },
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
      onSuccess: (data, variables) => {
        const syncedVisits = data.data;
        const visitTreatmentsMap = new Map<
          string,
          { treatments: Array<{ id: string; treatmentName: string; toothNumber: number; effectivePrice: number }>; totalPrice: number }
        >();
        for (const v of syncedVisits) {
          if (v.toothTreatments.length > 0) {
            visitTreatmentsMap.set(v.id, {
              treatments: v.toothTreatments.map((t) => ({
                id: t.id,
                treatmentName: t.treatmentName,
                toothNumber: t.toothNumber,
                effectivePrice: t.effectivePrice,
              })),
              totalPrice: v.totalPrice,
            });
          }
        }
        queryClient.setQueriesData<InvoiceListResponse>(
          { queryKey: invoicesKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((inv) => {
                const visitId = (inv as Record<string, unknown>).visitId as string | null | undefined;
                if (!visitId) return inv;
                const visitData = visitTreatmentsMap.get(visitId);
                if (!visitData) return inv;
                return {
                  ...inv,
                  treatments: visitData.treatments,
                  totalAmount: visitData.totalPrice,
                  balance: visitData.totalPrice - inv.paidAmount,
                };
              }),
            };
          }
        );
        invalidateVisitsAndHistory(queryClient, variables.patientId);
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      },
    });
  },
};

export const visits = hooks;
