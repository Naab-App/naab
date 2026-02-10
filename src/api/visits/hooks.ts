import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  optimisticallyAdjustDentistPatientCount,
  restoreDentistPatientCount
} from '@/api/dashboard/cache-utils';
import { dashboardKeys } from '@/api/dashboard/keys';
import { invoicesKeys } from '@/api/invoices';
import type { InvoiceListResponse } from '@/api/invoices/types';
import { patientsKeys } from '@/api/patients/keys';
import type { PatientResponse } from '@/api/patients/types';

import { invalidateVisitsAndHistory } from './cache-utils';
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
  UpdateVisitRequest,
  VisitListResponse,
  VisitResponse,
  VisitStatus,
  VisitsQueryOptions
} from './types';

interface MutationCallbacks<TData, TVariables> {
  onSuccess?: (data: TData, variables: TVariables) => void;
  onError?: (error: Error, variables: TVariables) => void;
}

type UpdateVisitVariables = {
  visitId: string;
  body: UpdateVisitRequest;
  patientId: string;
};

interface UpdateVisitMutationOptions
  extends MutationCallbacks<VisitResponse, UpdateVisitVariables> {
  invalidateOnSuccess?: boolean;
}

interface VisitOptimisticContext {
  previousLists: Map<string, VisitListResponse>;
  previousDentistPatientCounts: Map<string, number | undefined>;
  previousPatientData?: PatientResponse;
}

function saveVisitLists(
  queryClient: ReturnType<typeof useQueryClient>
): Map<string, VisitListResponse> {
  const listQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.lists()
  });
  const dateRangeQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.byDateRange()
  });
  const dateQueries = queryClient.getQueriesData<VisitListResponse>({
    queryKey: keys.byDate()
  });
  const allQueries = [...listQueries, ...dateRangeQueries, ...dateQueries];
  return new Map(
    allQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as VisitListResponse])
  );
}

function restoreVisitLists(
  queryClient: ReturnType<typeof useQueryClient>,
  previousLists: Map<string, VisitListResponse>
): void {
  for (const [keyStr, data] of previousLists) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

function findVisitInCachedLists(
  previousLists: Map<string, VisitListResponse>,
  visitId: string
): VisitResponse | undefined {
  for (const [, listData] of previousLists) {
    const visit = listData.data.find((v) => v.id === visitId);
    if (visit) return visit;
  }
  return undefined;
}

function restoreDentistPatientCounts(
  queryClient: ReturnType<typeof useQueryClient>,
  previousCounts: Map<string, number | undefined>
): void {
  for (const [dentistId, previousCount] of previousCounts) {
    restoreDentistPatientCount(queryClient, dentistId, previousCount);
  }
}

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
    options?: MutationCallbacks<VisitResponse, CreateVisitRequest>
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createVisit,
      onMutate: async (variables): Promise<VisitOptimisticContext> => {
        await queryClient.cancelQueries({
          queryKey: keys.lists(),
          exact: false
        });
        await queryClient.cancelQueries({
          queryKey: dashboardKeys.dentistPatients(variables.dentistId)
        });
        const previousLists = saveVisitLists(queryClient);
        const previousDentistPatientCounts = new Map<
          string,
          number | undefined
        >();

        const optimisticVisit: VisitResponse = {
          id: crypto.randomUUID(),
          patientId: variables.patientId,
          dentistId: variables.dentistId,
          branchId: variables.branchId,
          organizationId: '',
          title: variables.title ?? null,
          notes: variables.notes ?? null,
          status: 'draft',
          scheduledAt: variables.scheduledAt ?? null,
          completedAt: null,
          totalPrice: 0,
          dentistName: null,
          toothTreatments: [],
          stockItems: [],
          invoiceId: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        queryClient.setQueriesData<VisitListResponse>(
          { queryKey: keys.lists() },
          (old) => {
            if (!old) return old;
            return { ...old, data: [optimisticVisit, ...old.data] };
          }
        );

        const previousCount = optimisticallyAdjustDentistPatientCount(
          queryClient,
          variables.dentistId,
          1
        );
        previousDentistPatientCounts.set(variables.dentistId, previousCount);

        return { previousLists, previousDentistPatientCounts };
      },
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(queryClient, variables.patientId);
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables, context) => {
        if (context?.previousLists) {
          restoreVisitLists(queryClient, context.previousLists);
        }
        if (context?.previousDentistPatientCounts) {
          restoreDentistPatientCounts(
            queryClient,
            context.previousDentistPatientCounts
          );
        }
        options?.onError?.(error, variables);
      }
    });
  },

  useUpdateVisit: (options?: UpdateVisitMutationOptions) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ visitId, body }: UpdateVisitVariables) =>
        functions.updateVisit(visitId, body),
      onMutate: async (variables): Promise<VisitOptimisticContext> => {
        await queryClient.cancelQueries({ queryKey: keys.all, exact: false });
        const previousLists = saveVisitLists(queryClient);
        const previousDentistPatientCounts = new Map<
          string,
          number | undefined
        >();

        const updater = (old: VisitListResponse | undefined) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((v) =>
              v.id === variables.visitId
                ? {
                    ...v,
                    ...variables.body,
                    updatedAt: new Date().toISOString()
                  }
                : v
            )
          };
        };

        queryClient.setQueriesData<VisitListResponse>(
          { queryKey: keys.lists() },
          updater
        );
        queryClient.setQueriesData<VisitListResponse>(
          { queryKey: keys.byDateRange() },
          updater
        );
        queryClient.setQueriesData<VisitListResponse>(
          { queryKey: keys.byDate() },
          updater
        );

        if (variables.body.dentistId) {
          const existingVisit = findVisitInCachedLists(
            previousLists,
            variables.visitId
          );
          const oldDentistId = existingVisit?.dentistId;
          const newDentistId = variables.body.dentistId;

          if (oldDentistId && oldDentistId !== newDentistId) {
            await queryClient.cancelQueries({
              queryKey: dashboardKeys.dentistPatients(oldDentistId)
            });
            await queryClient.cancelQueries({
              queryKey: dashboardKeys.dentistPatients(newDentistId)
            });

            const prevOld = optimisticallyAdjustDentistPatientCount(
              queryClient,
              oldDentistId,
              -1
            );
            previousDentistPatientCounts.set(oldDentistId, prevOld);

            const prevNew = optimisticallyAdjustDentistPatientCount(
              queryClient,
              newDentistId,
              1
            );
            previousDentistPatientCounts.set(newDentistId, prevNew);
          }
        }

        let previousPatientData: PatientResponse | undefined;
        if (variables.body.status) {
          const existingVisitForStatus = findVisitInCachedLists(
            previousLists,
            variables.visitId
          );
          const oldStatus: VisitStatus | undefined =
            existingVisitForStatus?.status;
          const newStatus: VisitStatus = variables.body.status as VisitStatus;
          const wasLate = oldStatus === 'late';
          const isNowLate = newStatus === 'late';

          if (wasLate !== isNowLate) {
            const patientKey = patientsKeys.detail(variables.patientId);
            previousPatientData =
              queryClient.getQueryData<PatientResponse>(patientKey);
            if (previousPatientData) {
              const currentCount = previousPatientData.lateVisitCount ?? 0;
              const delta = isNowLate ? 1 : -1;
              queryClient.setQueryData<PatientResponse>(patientKey, {
                ...previousPatientData,
                lateVisitCount: Math.max(0, currentCount + delta)
              });
            }
          }
        }

        return {
          previousLists,
          previousDentistPatientCounts,
          previousPatientData
        };
      },
      onSuccess: (data, variables) => {
        if (options?.invalidateOnSuccess !== false) {
          invalidateVisitsAndHistory(
            queryClient,
            variables.patientId,
            variables.visitId
          );
        }
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables, context) => {
        if (context?.previousLists) {
          restoreVisitLists(queryClient, context.previousLists);
        }
        if (context?.previousDentistPatientCounts) {
          restoreDentistPatientCounts(
            queryClient,
            context.previousDentistPatientCounts
          );
        }
        if (context?.previousPatientData) {
          queryClient.setQueryData(
            patientsKeys.detail(variables.patientId),
            context.previousPatientData
          );
        }
        options?.onError?.(error, variables);
      }
    });
  },

  useDeleteVisit: (
    options?: MutationCallbacks<unknown, { visitId: string; patientId: string }>
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.delete,
      mutationFn: ({ visitId }: { visitId: string; patientId: string }) =>
        functions.deleteVisit(visitId),
      onMutate: async (variables): Promise<VisitOptimisticContext> => {
        await queryClient.cancelQueries({
          queryKey: keys.lists(),
          exact: false
        });
        await queryClient.cancelQueries({
          queryKey: keys.detail(variables.visitId)
        });
        const previousLists = saveVisitLists(queryClient);
        const previousDentistPatientCounts = new Map<
          string,
          number | undefined
        >();

        const deletedVisit = findVisitInCachedLists(
          previousLists,
          variables.visitId
        );

        queryClient.setQueriesData<VisitListResponse>(
          { queryKey: keys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.filter((v) => v.id !== variables.visitId)
            };
          }
        );

        queryClient.removeQueries({ queryKey: keys.detail(variables.visitId) });

        if (deletedVisit) {
          await queryClient.cancelQueries({
            queryKey: dashboardKeys.dentistPatients(deletedVisit.dentistId)
          });
          const previousCount = optimisticallyAdjustDentistPatientCount(
            queryClient,
            deletedVisit.dentistId,
            -1
          );
          previousDentistPatientCounts.set(
            deletedVisit.dentistId,
            previousCount
          );
        }

        return { previousLists, previousDentistPatientCounts };
      },
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables, context) => {
        if (context?.previousLists) {
          restoreVisitLists(queryClient, context.previousLists);
        }
        if (context?.previousDentistPatientCounts) {
          restoreDentistPatientCounts(
            queryClient,
            context.previousDentistPatientCounts
          );
        }
        options?.onError?.(error, variables);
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
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSuccess?.(
          data as unknown as ToothTreatmentResponse,
          variables
        );
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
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
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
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
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(
          queryClient,
          variables.patientId,
          variables.visitId
        );
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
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
      onSuccess: (data, variables) => {
        const syncedVisits = data.data;
        const visitTreatmentsMap = new Map<
          string,
          {
            treatments: Array<{
              id: string;
              treatmentName: string;
              toothNumber: number;
              effectivePrice: number;
            }>;
            totalPrice: number;
          }
        >();
        for (const v of syncedVisits) {
          if (v.toothTreatments.length > 0) {
            visitTreatmentsMap.set(v.id, {
              treatments: v.toothTreatments.map((t) => ({
                id: t.id,
                treatmentName: t.treatmentName,
                toothNumber: t.toothNumber,
                effectivePrice: t.effectivePrice
              })),
              totalPrice: v.totalPrice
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
                const visitId = (inv as Record<string, unknown>).visitId as
                  | string
                  | null
                  | undefined;
                if (!visitId) return inv;
                const visitData = visitTreatmentsMap.get(visitId);
                if (!visitData) return inv;
                return {
                  ...inv,
                  treatments: visitData.treatments,
                  totalAmount: visitData.totalPrice,
                  balance: visitData.totalPrice - inv.paidAmount
                };
              })
            };
          }
        );
        invalidateVisitsAndHistory(queryClient, variables.patientId);
        queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables);
      }
    });
  },

  useBatchSyncVisits: (
    options?: MutationCallbacks<BatchSyncResponse, BatchSyncRequest>
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.batchSync,
      mutationFn: functions.batchSync,
      onMutate: async (): Promise<VisitOptimisticContext> => {
        await queryClient.cancelQueries({ queryKey: keys.all, exact: false });
        const previousLists = saveVisitLists(queryClient);
        const previousDentistPatientCounts = new Map<
          string,
          number | undefined
        >();

        return { previousLists, previousDentistPatientCounts };
      },
      onSuccess: (data, variables) => {
        invalidateVisitsAndHistory(queryClient, variables.patientId);
        queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
        options?.onSuccess?.(data, variables);
      },
      onError: (error, variables, context) => {
        if (context?.previousLists) {
          restoreVisitLists(queryClient, context.previousLists);
        }
        if (context?.previousDentistPatientCounts) {
          restoreDentistPatientCounts(
            queryClient,
            context.previousDentistPatientCounts
          );
        }
        options?.onError?.(error, variables);
      }
    });
  }
};

export const visits = hooks;
