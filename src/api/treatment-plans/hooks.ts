import { appointmentsKeys } from '@/api/appointments/keys';
import type { AppointmentListResponse } from '@/api/appointments/types';
import { dashboardKeys } from '@/api/dashboard/keys';
import { dentistsKeys } from '@/api/dentists/keys';
import type {
  DentistListResponse,
  DentistSummaryListResponse
} from '@/api/dentists/types';
import { invoicesKeys } from '@/api/invoices/keys';
import type { InvoiceListResponse } from '@/api/invoices/types';
import { patientsKeys } from '@/api/patients/keys';
import type {
  PatientDentistsResponse,
  PatientListResponse
} from '@/api/patients/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type TreatmentPlanOptimisticContext,
  onErrorTreatmentPlan,
  onSettledTreatmentPlan
} from './cache-utils';
import { keys, treatmentPlansKeys } from './keys';
import { functions } from './requests';
import type {
  AddProcedureRequest,
  AddProcedureResponse,
  AssignProcedureStockRequest,
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  ProcedureStockItemsResponse,
  TreatmentPlanListResponse,
  TreatmentPlanResponse,
  TreatmentPlansQueryOptions,
  UpdateProcedureRequest,
  UpdateProcedureResponse,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';

interface MutationCallbacks<TData, TVariables, TContext> {
  onMutate?: (
    variables: TVariables
  ) => Promise<TContext | undefined> | TContext | undefined;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onError?: (
    error: Error,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

function saveAllListQueries(
  queryClient: ReturnType<typeof useQueryClient>
): Map<string, TreatmentPlanListResponse> {
  const allListQueries = queryClient.getQueriesData<TreatmentPlanListResponse>({
    queryKey: treatmentPlansKeys.lists()
  });
  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [
        JSON.stringify(key),
        data as TreatmentPlanListResponse
      ])
  );
}

function saveAllPatientListQueries(
  queryClient: ReturnType<typeof useQueryClient>
): Map<string, PatientListResponse> {
  const allListQueries = queryClient.getQueriesData<PatientListResponse>({
    queryKey: patientsKeys.lists()
  });
  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as PatientListResponse])
  );
}

function saveAllInvoiceListQueries(
  queryClient: ReturnType<typeof useQueryClient>
): Map<string, InvoiceListResponse> {
  const allListQueries = queryClient.getQueriesData<InvoiceListResponse>({
    queryKey: invoicesKeys.lists()
  });
  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as InvoiceListResponse])
  );
}

function saveAllAppointmentListQueries(
  queryClient: ReturnType<typeof useQueryClient>
): Map<string, AppointmentListResponse> {
  const allListQueries = queryClient.getQueriesData<AppointmentListResponse>({
    queryKey: appointmentsKeys.lists()
  });
  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [
        JSON.stringify(key),
        data as AppointmentListResponse
      ])
  );
}

type ExtendedTreatmentPlanOptimisticContext = TreatmentPlanOptimisticContext & {
  previousPatientLists?: Map<string, PatientListResponse>;
};

type DeleteTreatmentPlanOptimisticContext = TreatmentPlanOptimisticContext & {
  previousInvoiceLists?: Map<string, InvoiceListResponse>;
  previousAppointmentLists?: Map<string, AppointmentListResponse>;
};

function findDentistFromCache(
  queryClient: ReturnType<typeof useQueryClient>,
  dentistId: string
): {
  id: string;
  memberId: string;
  userId: string;
  specialization?: string | null;
  user: { id: string; name: string; image?: string | null };
} | null {
  const listQueries = queryClient.getQueriesData<DentistListResponse>({
    queryKey: dentistsKeys.lists()
  });
  for (const [, data] of listQueries) {
    const dentist = data?.data.find((item) => item.id === dentistId);
    if (dentist && dentist.user) {
      return {
        id: dentist.id,
        memberId: dentist.memberId,
        userId: dentist.userId ?? '',
        specialization: dentist.specialization ?? null,
        user: {
          id: dentist.user.id,
          name: dentist.user.name,
          image: dentist.user.image ?? null
        }
      };
    }
  }
  const summaryQueries = queryClient.getQueriesData<DentistSummaryListResponse>(
    {
      queryKey: dentistsKeys.summaries()
    }
  );
  for (const [, data] of summaryQueries) {
    const dentist = data?.data.find((item) => item.id === dentistId);
    if (dentist) {
      return {
        id: dentist.id,
        memberId: dentist.memberId,
        userId: dentist.userId,
        specialization: dentist.specialization ?? null,
        user: {
          id: dentist.user.id,
          name: dentist.user.name,
          image: dentist.user.image ?? null
        }
      };
    }
  }
  return null;
}

function addPatientDentistToCache(
  queryClient: ReturnType<typeof useQueryClient>,
  patientId: string,
  dentistId: string
): void {
  const dentist = findDentistFromCache(queryClient, dentistId);
  if (!dentist) return;
  queryClient.setQueryData<PatientDentistsResponse>(
    patientsKeys.patientDentists(patientId),
    (old) => {
      const existing = old ?? [];
      if (existing.some((item) => item.id === dentist.id)) {
        return existing;
      }
      return [...existing, dentist];
    }
  );
}

function findTreatmentPlanInLists(
  lists: Map<string, TreatmentPlanListResponse>,
  treatmentPlanId: string
): TreatmentPlanListResponse['data'][number] | undefined {
  for (const data of lists.values()) {
    const found = data.data.find((item) => item.id === treatmentPlanId);
    if (found) return found;
  }
  return undefined;
}

function updateLinkedInvoiceCache(
  queryClient: ReturnType<typeof useQueryClient>,
  treatmentPlanId: string,
  newEstimatedCost: number
): void {
  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((invoice) => {
          if (invoice.treatmentPlanId !== treatmentPlanId) return invoice;
          const newBalance = newEstimatedCost - invoice.paidAmount;
          return {
            ...invoice,
            totalAmount: newEstimatedCost,
            balance: newBalance,
            updatedAt: new Date().toISOString()
          };
        })
      };
    }
  );
}

export const hooks = {
  useGetTreatmentPlans: (
    params?: GetTreatmentPlansQueryParams,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlans>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getTreatmentPlans(params),
      ...options
    });
  },

  useGetTreatmentPlan: (
    treatmentPlanId: string,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlan>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(treatmentPlanId),
      queryFn: () => functions.getTreatmentPlan(treatmentPlanId),
      enabled: !!treatmentPlanId,
      ...options
    });
  },

  useCreateTreatmentPlan: (
    options?: MutationCallbacks<
      CreateTreatmentPlanResponse,
      CreateTreatmentPlanRequest,
      ExtendedTreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      CreateTreatmentPlanResponse,
      Error,
      CreateTreatmentPlanRequest,
      ExtendedTreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.create,
      mutationFn: functions.createTreatmentPlan,
      onMutate: async (variables) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        await queryClient.cancelQueries({
          queryKey: patientsKeys.lists()
        });
        const previousLists = saveAllListQueries(queryClient);
        const previousPatientLists = saveAllPatientListQueries(queryClient);
        const optimisticPlan: TreatmentPlanListResponse['data'][number] = {
          id: crypto.randomUUID(),
          patientId: variables.patientId,
          dentistId: variables.dentistId,
          organizationId: '',
          title: variables.title,
          description: variables.description ?? null,
          status: variables.status ?? 'pending',
          estimatedCost: variables.procedures?.reduce((sum, proc) => sum + (proc.cost ?? 0), 0) ?? 0,
          notes: variables.notes ?? null,
          totalPaid: 0,
          isReadOnly: false,
          readOnlyReasons: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: [optimisticPlan, ...old.data],
              meta: {
                ...old.meta,
                total: old.meta.total + 1
              }
            };
          }
        );
        queryClient.setQueriesData<PatientListResponse>(
          { queryKey: patientsKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((patient) =>
                patient.id === variables.patientId
                  ? { ...patient, lastTreatmentTitle: variables.title }
                  : patient
              )
            };
          }
        );
        addPatientDentistToCache(
          queryClient,
          variables.patientId,
          variables.dentistId
        );
        return {
          previousDetail: undefined,
          previousLists,
          previousPatientLists
        };
      },
      onError: (error, variables, context) => {
        onErrorTreatmentPlan(queryClient, undefined, context);
        if (context?.previousPatientLists) {
          context.previousPatientLists.forEach((data, key) => {
            queryClient.setQueryData(JSON.parse(key), data);
          });
        }
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledTreatmentPlan(queryClient);
        queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
        queryClient.invalidateQueries({ queryKey: patientsKeys.dentists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateTreatmentPlan: (
    options?: MutationCallbacks<
      UpdateTreatmentPlanResponse,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      UpdateTreatmentPlanResponse,
      Error,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.update,
      mutationFn: ({ treatmentPlanId, body }) =>
        functions.updateTreatmentPlan(treatmentPlanId, body),
      onMutate: async ({ treatmentPlanId, body }) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );
        const previousLists = saveAllListQueries(queryClient);
        const planFromLists = findTreatmentPlanInLists(
          previousLists,
          treatmentPlanId
        );
        const patientId = previousDetail?.patientId ?? planFromLists?.patientId;
        if (previousDetail) {
          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            { ...previousDetail, ...body, updatedAt: new Date().toISOString() }
          );
        }
        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === treatmentPlanId
                  ? { ...item, ...body, updatedAt: new Date().toISOString() }
                  : item
              )
            };
          }
        );
        if (patientId && body.dentistId) {
          addPatientDentistToCache(queryClient, patientId, body.dentistId);
        }
        return { previousDetail, previousLists };
      },
      onError: (error, variables, context) => {
        onErrorTreatmentPlan(queryClient, variables.treatmentPlanId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledTreatmentPlan(queryClient, variables.treatmentPlanId);
        queryClient.invalidateQueries({ queryKey: patientsKeys.dentists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteTreatmentPlan: (
    options?: MutationCallbacks<
      void,
      string,
      DeleteTreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      void,
      Error,
      string,
      DeleteTreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.delete,
      mutationFn: async (treatmentPlanId: string) => {
        await functions.deleteTreatmentPlan(treatmentPlanId);
      },
      onMutate: async (treatmentPlanId) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        await queryClient.cancelQueries({
          queryKey: invoicesKeys.lists()
        });
        await queryClient.cancelQueries({
          queryKey: appointmentsKeys.lists()
        });
        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );
        const previousLists = saveAllListQueries(queryClient);
        const previousInvoiceLists = saveAllInvoiceListQueries(queryClient);
        const previousAppointmentLists =
          saveAllAppointmentListQueries(queryClient);
        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.filter((item) => item.id !== treatmentPlanId),
              meta: {
                ...old.meta,
                total: Math.max(0, old.meta.total - 1)
              }
            };
          }
        );
        queryClient.setQueriesData<InvoiceListResponse>(
          { queryKey: invoicesKeys.lists() },
          (old) => {
            if (!old) return old;
            const filteredData = old.data.filter(
              (invoice) => invoice.treatmentPlanId !== treatmentPlanId
            );
            return {
              ...old,
              data: filteredData,
              meta: {
                ...old.meta,
                total: filteredData.length
              }
            };
          }
        );
        queryClient.setQueriesData<AppointmentListResponse>(
          { queryKey: appointmentsKeys.lists() },
          (old) => {
            if (!old) return old;
            const filteredData = old.data.filter(
              (appointment) => appointment.treatmentPlanId !== treatmentPlanId
            );
            return {
              ...old,
              data: filteredData,
              meta: {
                ...old.meta,
                total: filteredData.length
              }
            };
          }
        );
        queryClient.removeQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        return {
          previousDetail,
          previousLists,
          previousInvoiceLists,
          previousAppointmentLists
        };
      },
      onError: (error, variables, context) => {
        onErrorTreatmentPlan(queryClient, variables, context);
        if (context?.previousInvoiceLists) {
          context.previousInvoiceLists.forEach((data, key) => {
            queryClient.setQueryData(JSON.parse(key), data);
          });
        }
        if (context?.previousAppointmentLists) {
          context.previousAppointmentLists.forEach((data, key) => {
            queryClient.setQueryData(JSON.parse(key), data);
          });
        }
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledTreatmentPlan(queryClient, variables);
        queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAddProcedure: (
    options?: MutationCallbacks<
      AddProcedureResponse,
      { treatmentPlanId: string; body: AddProcedureRequest },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      AddProcedureResponse,
      Error,
      { treatmentPlanId: string; body: AddProcedureRequest },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.addProcedure,
      mutationFn: ({ treatmentPlanId, body }) =>
        functions.addProcedure(treatmentPlanId, body),
      onMutate: async ({ treatmentPlanId, body }) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );
        const previousLists = saveAllListQueries(queryClient);
        const procedureCost = body.cost ?? 0;
        const newEstimatedCost =
          (previousDetail?.estimatedCost ?? 0) + procedureCost;
        if (previousDetail) {
          const optimisticProcedure = {
            id: crypto.randomUUID(),
            treatmentPlanId,
            name: body.name,
            description: body.description ?? null,
            toothNumber: body.toothNumber ?? null,
            status: body.status ?? 'pending',
            stepOrder:
              body.stepOrder ?? (previousDetail.procedures?.length ?? 0) + 1,
            cost: procedureCost,
            paidAmount: 0,
            notes: body.notes ?? null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            {
              ...previousDetail,
              estimatedCost: newEstimatedCost,
              procedures: [
                ...(previousDetail.procedures ?? []),
                optimisticProcedure
              ]
            }
          );
        }
        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === treatmentPlanId
                  ? {
                      ...item,
                      estimatedCost: newEstimatedCost,
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );
        updateLinkedInvoiceCache(
          queryClient,
          treatmentPlanId,
          newEstimatedCost
        );
        const planFromLists = findTreatmentPlanInLists(
          previousLists,
          treatmentPlanId
        );
        const patientId = previousDetail?.patientId ?? planFromLists?.patientId;
        if (patientId && body.dentistId) {
          addPatientDentistToCache(queryClient, patientId, body.dentistId);
        }
        return { previousDetail, previousLists };
      },
      onError: (error, variables, context) => {
        if (context?.previousDetail) {
          queryClient.setQueryData(
            treatmentPlansKeys.detail(variables.treatmentPlanId),
            context.previousDetail
          );
        }
        if (context?.previousLists) {
          context.previousLists.forEach((data, key) => {
            queryClient.setQueryData(JSON.parse(key), data);
          });
        }
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
        queryClient.invalidateQueries({
          queryKey: dashboardKeys.popularTreatments()
        });
        queryClient.invalidateQueries({ queryKey: patientsKeys.dentists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateProcedure: (
    options?: MutationCallbacks<
      UpdateProcedureResponse,
      {
        treatmentPlanId: string;
        procedureId: string;
        body: UpdateProcedureRequest;
      },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      UpdateProcedureResponse,
      Error,
      {
        treatmentPlanId: string;
        procedureId: string;
        body: UpdateProcedureRequest;
      },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.updateProcedure,
      mutationFn: ({ treatmentPlanId, procedureId, body }) =>
        functions.updateProcedure(treatmentPlanId, procedureId, body),
      onMutate: async ({ treatmentPlanId, procedureId, body }) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );
        const previousLists = saveAllListQueries(queryClient);
        let newEstimatedCost = previousDetail?.estimatedCost ?? 0;
        if (previousDetail?.procedures && body.cost !== undefined) {
          const oldProcedure = previousDetail.procedures.find(
            (p) => p.id === procedureId
          );
          const oldCost = oldProcedure?.cost ?? 0;
          const costDiff = body.cost - oldCost;
          newEstimatedCost = (previousDetail.estimatedCost ?? 0) + costDiff;
          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            {
              ...previousDetail,
              estimatedCost: newEstimatedCost,
              procedures: previousDetail.procedures.map((proc) =>
                proc.id === procedureId
                  ? { ...proc, ...body, updatedAt: new Date().toISOString() }
                  : proc
              )
            }
          );
        } else if (previousDetail?.procedures) {
          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            {
              ...previousDetail,
              procedures: previousDetail.procedures.map((proc) =>
                proc.id === procedureId
                  ? { ...proc, ...body, updatedAt: new Date().toISOString() }
                  : proc
              )
            }
          );
        }
        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === treatmentPlanId
                  ? {
                      ...item,
                      estimatedCost: newEstimatedCost,
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );
        updateLinkedInvoiceCache(
          queryClient,
          treatmentPlanId,
          newEstimatedCost
        );
        const planFromLists = findTreatmentPlanInLists(
          previousLists,
          treatmentPlanId
        );
        const patientId = previousDetail?.patientId ?? planFromLists?.patientId;
        if (patientId && body.dentistId) {
          addPatientDentistToCache(queryClient, patientId, body.dentistId);
        }
        return { previousDetail, previousLists };
      },
      onError: (error, variables, context) => {
        if (context?.previousDetail) {
          queryClient.setQueryData(
            treatmentPlansKeys.detail(variables.treatmentPlanId),
            context.previousDetail
          );
        }
        if (context?.previousLists) {
          context.previousLists.forEach((data, key) => {
            queryClient.setQueryData(JSON.parse(key), data);
          });
        }
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
        queryClient.invalidateQueries({
          queryKey: dashboardKeys.popularTreatments()
        });
        queryClient.invalidateQueries({ queryKey: patientsKeys.dentists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteProcedure: (
    options?: MutationCallbacks<
      void,
      { treatmentPlanId: string; procedureId: string },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      void,
      Error,
      { treatmentPlanId: string; procedureId: string },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.deleteProcedure,
      mutationFn: async ({ treatmentPlanId, procedureId }) => {
        await functions.deleteProcedure(treatmentPlanId, procedureId);
      },
      onMutate: async ({ treatmentPlanId, procedureId }) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );
        const previousLists = saveAllListQueries(queryClient);
        let newEstimatedCost = previousDetail?.estimatedCost ?? 0;
        if (previousDetail?.procedures) {
          const deletedProcedure = previousDetail.procedures.find(
            (p) => p.id === procedureId
          );
          const deletedCost = deletedProcedure?.cost ?? 0;
          newEstimatedCost = Math.max(
            0,
            (previousDetail.estimatedCost ?? 0) - deletedCost
          );
          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            {
              ...previousDetail,
              estimatedCost: newEstimatedCost,
              procedures: previousDetail.procedures.filter(
                (proc) => proc.id !== procedureId
              )
            }
          );
        }
        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === treatmentPlanId
                  ? {
                      ...item,
                      estimatedCost: newEstimatedCost,
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );
        updateLinkedInvoiceCache(
          queryClient,
          treatmentPlanId,
          newEstimatedCost
        );
        return { previousDetail, previousLists };
      },
      onError: (error, variables, context) => {
        if (context?.previousDetail) {
          queryClient.setQueryData(
            treatmentPlansKeys.detail(variables.treatmentPlanId),
            context.previousDetail
          );
        }
        if (context?.previousLists) {
          context.previousLists.forEach((data, key) => {
            queryClient.setQueryData(JSON.parse(key), data);
          });
        }
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
        queryClient.invalidateQueries({
          queryKey: dashboardKeys.popularTreatments()
        });
        queryClient.invalidateQueries({ queryKey: patientsKeys.dentists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useGetProcedureStockItems: (
    treatmentPlanId: string,
    procedureId: string,
    options?: TreatmentPlansQueryOptions<ProcedureStockItemsResponse>
  ) => {
    return useQuery({
      queryKey: treatmentPlansKeys.procedureStockItems(
        treatmentPlanId,
        procedureId
      ),
      queryFn: () =>
        functions.getProcedureStockItems(treatmentPlanId, procedureId),
      enabled: !!treatmentPlanId && !!procedureId,
      ...options
    });
  },

  useAssignProcedureStockItems: (
    options?: MutationCallbacks<
      ProcedureStockItemsResponse,
      {
        treatmentPlanId: string;
        procedureId: string;
        body: AssignProcedureStockRequest;
      },
      undefined
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      ProcedureStockItemsResponse,
      Error,
      {
        treatmentPlanId: string;
        procedureId: string;
        body: AssignProcedureStockRequest;
      },
      undefined
    >({
      mutationKey: treatmentPlansKeys.assignProcedureStock,
      mutationFn: ({ treatmentPlanId, procedureId, body }) =>
        functions.assignProcedureStockItems(treatmentPlanId, procedureId, body),
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.procedureStockItems(
            variables.treatmentPlanId,
            variables.procedureId
          )
        });
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  },

  useRemoveProcedureStockItem: (
    options?: MutationCallbacks<
      void,
      { treatmentPlanId: string; procedureId: string; stockItemId: string },
      undefined
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      void,
      Error,
      { treatmentPlanId: string; procedureId: string; stockItemId: string },
      undefined
    >({
      mutationKey: treatmentPlansKeys.removeProcedureStock,
      mutationFn: ({ treatmentPlanId, procedureId, stockItemId }) =>
        functions.removeProcedureStockItem(
          treatmentPlanId,
          procedureId,
          stockItemId
        ),
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.procedureStockItems(
            variables.treatmentPlanId,
            variables.procedureId
          )
        });
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      }
    });
  }
};

export const treatmentPlans = hooks;
