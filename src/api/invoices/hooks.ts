import { dentistsKeys } from '@/api/dentists/keys';
import type { DentistListResponse } from '@/api/dentists/types';
import { patientsKeys } from '@/api/patients/keys';
import type { PatientListResponse } from '@/api/patients/types';
import {
  type DentistCommission,
  type OptimisticPaymentData,
  type ProcedureForDistribution,
  type TreasuryOptimisticContext,
  calculatePaymentDistribution,
  invalidateTreasuryQueries,
  optimisticallyUpdateTreasury,
  restoreTreasuryQueries,
  saveTreasuryQueries
} from '@/api/treasury/cache-utils';
import { treasuryKeys } from '@/api/treasury/keys';
import { treatmentPlansKeys } from '@/api/treatment-plans/keys';
import type {
  TreatmentPlanListResponse,
  TreatmentPlanResponse
} from '@/api/treatment-plans/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type InvoiceOptimisticContext,
  onErrorInvoice,
  onMutateDeleteInvoice,
  onSettledInvoice
} from './cache-utils';
import { keys as invoicesKeys } from './keys';
import { functions } from './requests';
import type {
  AddInvoicePaymentRequest,
  AddInvoicePaymentResponse,
  CancelInvoiceResponse,
  CreateInvoiceRequest,
  CreateInvoiceResponse,
  GetInvoicesQueryParams,
  InvoiceListResponse,
  InvoiceProcedure,
  InvoiceResponse,
  InvoicesQueryOptions,
  IssueInvoiceResponse,
  UpdateInvoiceRequest,
  UpdateInvoiceResponse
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

type CreateInvoiceVariables = CreateInvoiceRequest & {
  procedures?: InvoiceProcedure[];
  totalDurationMinutes?: number;
};

function saveAllListQueries(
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

function saveAllTreatmentPlanListQueries(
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

type ProcedureWithPayment = NonNullable<
  TreatmentPlanResponse['procedures']
>[number];

function distributePaymentToProcedures(
  procedures: ProcedureWithPayment[],
  paymentAmount: number
): ProcedureWithPayment[] {
  const sortedProcedures = [...procedures].sort((a, b) => {
    const dateA = a.scheduledAt
      ? new Date(a.scheduledAt as string).getTime()
      : Infinity;
    const dateB = b.scheduledAt
      ? new Date(b.scheduledAt as string).getTime()
      : Infinity;
    if (dateA !== dateB) return dateA - dateB;
    return (a.stepOrder ?? 0) - (b.stepOrder ?? 0);
  });

  let remainingPayment = paymentAmount;
  return sortedProcedures.map((proc) => {
    const currentPaidAmount = proc.paidAmount ?? 0;
    const remainingCost = proc.cost - currentPaidAmount;

    if (remainingPayment <= 0 || remainingCost <= 0) {
      return proc;
    }

    const paymentForThisProcedure = Math.min(remainingPayment, remainingCost);
    remainingPayment -= paymentForThisProcedure;

    return {
      ...proc,
      paidAmount: currentPaidAmount + paymentForThisProcedure
    };
  });
}

type ExtendedInvoiceOptimisticContext = InvoiceOptimisticContext & {
  previousPatientLists?: Map<string, PatientListResponse>;
  previousTreatmentPlanLists?: Map<string, TreatmentPlanListResponse>;
  previousTreatmentPlanDetail?: TreatmentPlanResponse;
  treasuryContext?: TreasuryOptimisticContext;
  patientId?: string;
  treatmentPlanId?: string | null;
  paymentAmount?: number;
};

function getDentistsFromCache(
  queryClient: ReturnType<typeof useQueryClient>
): DentistCommission[] {
  const dentistQueries = queryClient.getQueriesData<DentistListResponse>({
    queryKey: dentistsKeys.lists()
  });

  const dentists: DentistCommission[] = [];
  const seenIds = new Set<string>();

  for (const [, data] of dentistQueries) {
    if (!data?.data) continue;
    for (const dentist of data.data) {
      if (seenIds.has(dentist.id)) continue;
      seenIds.add(dentist.id);
      dentists.push({
        id: dentist.id,
        name: dentist.user.name,
        commissionRate: dentist.commissionRate ?? 100
      });
    }
  }

  return dentists;
}

function getProceduresFromInvoice(
  invoice: InvoiceResponse | undefined,
  treatmentPlanLists: Map<string, TreatmentPlanListResponse>,
  existingPaidAmount: number
): ProcedureForDistribution[] {
  if (!invoice?.treatmentPlanId) return [];

  for (const [, listData] of treatmentPlanLists) {
    const plan = listData.data.find((p) => p.id === invoice.treatmentPlanId);
    if (plan?.procedures && Array.isArray(plan.procedures)) {
      const procedures = plan.procedures as Array<{
        id: string;
        dentistId?: string | null;
        cost: number;
        scheduledAt?: string | null;
        stepOrder?: number;
      }>;

      const sortedProcedures = [...procedures].sort((a, b) => {
        if (a.scheduledAt && b.scheduledAt) {
          const dateA = new Date(a.scheduledAt).getTime();
          const dateB = new Date(b.scheduledAt).getTime();
          if (dateA !== dateB) return dateA - dateB;
        } else if (a.scheduledAt) {
          return -1;
        } else if (b.scheduledAt) {
          return 1;
        }
        return (a.stepOrder ?? 0) - (b.stepOrder ?? 0);
      });

      let remainingPaid = existingPaidAmount;
      return sortedProcedures.map((proc) => {
        const paidForThis = Math.min(remainingPaid, proc.cost);
        remainingPaid = Math.max(0, remainingPaid - proc.cost);
        return {
          id: proc.id,
          dentistId: proc.dentistId ?? null,
          cost: proc.cost,
          scheduledAt: proc.scheduledAt ?? null,
          stepOrder: proc.stepOrder,
          paidAmount: paidForThis
        };
      });
    }
  }

  return [];
}

export const invoices = {
  useGetInvoices: (
    params?: GetInvoicesQueryParams,
    options?: InvoicesQueryOptions<
      Awaited<ReturnType<typeof functions.getInvoices>>
    >
  ) => {
    return useQuery({
      queryKey: invoicesKeys.list(params),
      queryFn: () => functions.getInvoices(params),
      ...options
    });
  },

  useGetInvoice: (
    invoiceId: string,
    options?: InvoicesQueryOptions<
      Awaited<ReturnType<typeof functions.getInvoice>>
    >
  ) => {
    return useQuery({
      queryKey: invoicesKeys.detail(invoiceId),
      queryFn: () => functions.getInvoice(invoiceId),
      enabled: !!invoiceId,
      ...options
    });
  },

  useCreateInvoice: (
    options?: MutationCallbacks<
      CreateInvoiceResponse,
      CreateInvoiceVariables,
      ExtendedInvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      CreateInvoiceResponse,
      Error,
      CreateInvoiceVariables,
      ExtendedInvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.create,
      mutationFn: async (variables) => {
        const { procedures, totalDurationMinutes, ...body } = variables;
        void procedures;
        void totalDurationMinutes;
        const created = await functions.createInvoice(body);
        if (created.status === 'draft') {
          return functions.issueInvoice(created.id);
        }
        return created;
      },
      onMutate: async (variables) => {
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        const previousLists = saveAllListQueries(queryClient);
        const previousTreatmentPlanLists =
          saveAllTreatmentPlanListQueries(queryClient);
        const optimisticInvoiceId = crypto.randomUUID();
        const optimisticInvoiceNumber = `INV-${Date.now()}`;
        const optimisticInvoice = {
          id: optimisticInvoiceId,
          invoiceNumber: optimisticInvoiceNumber,
          patientId: variables.patientId,
          treatmentPlanId: variables.treatmentPlanId ?? null,
          organizationId: '',
          title: variables.title,
          status: 'pending' as const,
          totalAmount: variables.totalAmount,
          paidAmount: 0,
          balance: variables.totalAmount,
          dueDate: variables.dueDate ?? null,
          notes: variables.notes ?? null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        queryClient.setQueriesData<InvoiceListResponse>(
          { queryKey: invoicesKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: [optimisticInvoice, ...old.data],
              meta: {
                ...old.meta,
                total: old.meta.total + 1
              }
            };
          }
        );
        if (variables.treatmentPlanId) {
          queryClient.setQueriesData<TreatmentPlanListResponse>(
            { queryKey: treatmentPlansKeys.lists() },
            (old) => {
              if (!old) return old;
              return {
                ...old,
                data: old.data.map((plan) => {
                  if (plan.id !== variables.treatmentPlanId) return plan;
                  return {
                    ...plan,
                    invoice: {
                      id: optimisticInvoiceId,
                      invoiceNumber: optimisticInvoiceNumber,
                      status: 'pending' as const
                    }
                  };
                })
              };
            }
          );
        }
        return {
          previousDetail: undefined,
          previousLists,
          previousTreatmentPlanLists,
          treatmentPlanId: variables.treatmentPlanId
        };
      },
      onError: (error, variables, context) => {
        onErrorInvoice(queryClient, undefined, context);
        if (context?.previousTreatmentPlanLists) {
          for (const [keyStr, data] of context.previousTreatmentPlanLists) {
            queryClient.setQueryData(JSON.parse(keyStr), data);
          }
        }
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvoice(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateInvoice: (
    options?: MutationCallbacks<
      UpdateInvoiceResponse,
      { invoiceId: string; body: UpdateInvoiceRequest },
      InvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      UpdateInvoiceResponse,
      Error,
      { invoiceId: string; body: UpdateInvoiceRequest },
      InvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.update,
      mutationFn: ({ invoiceId, body }) =>
        functions.updateInvoice(invoiceId, body),
      onMutate: async ({ invoiceId, body }) => {
        await queryClient.cancelQueries({
          queryKey: invoicesKeys.detail(invoiceId)
        });
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });
        const previousDetail = queryClient.getQueryData<InvoiceResponse>(
          invoicesKeys.detail(invoiceId)
        );
        const previousLists = saveAllListQueries(queryClient);
        if (previousDetail) {
          queryClient.setQueryData<InvoiceResponse>(
            invoicesKeys.detail(invoiceId),
            { ...previousDetail, ...body, updatedAt: new Date().toISOString() }
          );
        }
        queryClient.setQueriesData<InvoiceListResponse>(
          { queryKey: invoicesKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === invoiceId
                  ? { ...item, ...body, updatedAt: new Date().toISOString() }
                  : item
              )
            };
          }
        );
        return { previousDetail, previousLists };
      },
      onError: (error, variables, context) => {
        onErrorInvoice(queryClient, variables.invoiceId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvoice(queryClient, variables.invoiceId);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useIssueInvoice: (
    options?: MutationCallbacks<
      IssueInvoiceResponse,
      string,
      InvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      IssueInvoiceResponse,
      Error,
      string,
      InvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.issue,
      mutationFn: functions.issueInvoice,
      onMutate: async (invoiceId) => {
        await queryClient.cancelQueries({
          queryKey: invoicesKeys.detail(invoiceId)
        });
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });
        const previousDetail = queryClient.getQueryData<InvoiceResponse>(
          invoicesKeys.detail(invoiceId)
        );
        const previousLists = saveAllListQueries(queryClient);
        if (previousDetail) {
          queryClient.setQueryData<InvoiceResponse>(
            invoicesKeys.detail(invoiceId),
            {
              ...previousDetail,
              status: 'pending',
              updatedAt: new Date().toISOString()
            }
          );
        }
        queryClient.setQueriesData<InvoiceListResponse>(
          { queryKey: invoicesKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === invoiceId
                  ? {
                      ...item,
                      status: 'pending' as const,
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );
        return { previousDetail, previousLists };
      },
      onError: (error, variables, context) => {
        onErrorInvoice(queryClient, variables, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvoice(queryClient, variables);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCancelInvoice: (
    options?: MutationCallbacks<
      CancelInvoiceResponse,
      string,
      ExtendedInvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      CancelInvoiceResponse,
      Error,
      string,
      ExtendedInvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.cancel,
      mutationFn: functions.cancelInvoice,
      onMutate: async (invoiceId) => {
        await queryClient.cancelQueries({
          queryKey: invoicesKeys.detail(invoiceId)
        });
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });
        await queryClient.cancelQueries({ queryKey: patientsKeys.lists() });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        const previousDetail = queryClient.getQueryData<InvoiceResponse>(
          invoicesKeys.detail(invoiceId)
        );
        const previousLists = saveAllListQueries(queryClient);
        const previousPatientLists = saveAllPatientListQueries(queryClient);
        const previousTreatmentPlanLists =
          saveAllTreatmentPlanListQueries(queryClient);
        let invoiceFromList: InvoiceListResponse['data'][number] | undefined;
        for (const [, listData] of previousLists) {
          const found = listData.data.find((item) => item.id === invoiceId);
          if (found) {
            invoiceFromList = found;
            break;
          }
        }
        const patientId =
          previousDetail?.patientId ?? invoiceFromList?.patientId;
        const treatmentPlanId =
          previousDetail?.treatmentPlanId ?? invoiceFromList?.treatmentPlanId;
        const paidAmount =
          previousDetail?.paidAmount ?? invoiceFromList?.paidAmount ?? 0;
        const totalAmount =
          previousDetail?.totalAmount ?? invoiceFromList?.totalAmount ?? 0;
        if (previousDetail) {
          queryClient.setQueryData<InvoiceResponse>(
            invoicesKeys.detail(invoiceId),
            {
              ...previousDetail,
              status: 'cancelled',
              paidAmount: 0,
              balance: previousDetail.totalAmount,
              payments: [],
              updatedAt: new Date().toISOString()
            }
          );
        }
        queryClient.setQueriesData<InvoiceListResponse>(
          { queryKey: invoicesKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === invoiceId
                  ? {
                      ...item,
                      status: 'cancelled' as const,
                      paidAmount: 0,
                      balance: item.totalAmount,
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );
        if (patientId) {
          queryClient.setQueriesData<PatientListResponse>(
            { queryKey: patientsKeys.lists() },
            (old) => {
              if (!old) return old;
              return {
                ...old,
                data: old.data.map((patient) => {
                  if (patient.id !== patientId) return patient;
                  const patientWithFinancials = patient as typeof patient & {
                    totalPaid?: number;
                    totalUnpaid?: number;
                  };
                  return {
                    ...patient,
                    totalPaid: Math.max(
                      0,
                      (patientWithFinancials.totalPaid ?? 0) - paidAmount
                    ),
                    totalUnpaid: Math.max(
                      0,
                      (patientWithFinancials.totalUnpaid ?? 0) -
                        (totalAmount - paidAmount)
                    )
                  };
                })
              };
            }
          );
        }
        if (treatmentPlanId) {
          queryClient.setQueriesData<TreatmentPlanListResponse>(
            { queryKey: treatmentPlansKeys.lists() },
            (old) => {
              if (!old) return old;
              return {
                ...old,
                data: old.data.map((plan) => {
                  if (plan.id !== treatmentPlanId) return plan;
                  return {
                    ...plan,
                    totalPaid: Math.max(0, (plan.totalPaid ?? 0) - paidAmount),
                    invoice: {
                      ...plan.invoice,
                      id: plan.invoice?.id ?? '',
                      invoiceNumber: plan.invoice?.invoiceNumber ?? '',
                      status: 'cancelled' as const
                    }
                  };
                })
              };
            }
          );
        }
        return {
          previousDetail,
          previousLists,
          previousPatientLists,
          previousTreatmentPlanLists,
          patientId,
          treatmentPlanId,
          paymentAmount: paidAmount
        };
      },
      onError: (error, variables, context) => {
        onErrorInvoice(queryClient, variables, context);
        if (context?.previousPatientLists) {
          for (const [keyStr, data] of context.previousPatientLists) {
            queryClient.setQueryData(JSON.parse(keyStr), data);
          }
        }
        if (context?.previousTreatmentPlanLists) {
          for (const [keyStr, data] of context.previousTreatmentPlanLists) {
            queryClient.setQueryData(JSON.parse(keyStr), data);
          }
        }
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvoice(queryClient, variables);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAddInvoicePayment: (
    options?: MutationCallbacks<
      AddInvoicePaymentResponse,
      { invoiceId: string; body: AddInvoicePaymentRequest },
      ExtendedInvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      AddInvoicePaymentResponse,
      Error,
      { invoiceId: string; body: AddInvoicePaymentRequest },
      ExtendedInvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.addPayment,
      mutationFn: ({ invoiceId, body }) =>
        functions.addInvoicePayment(invoiceId, body),
      onMutate: async ({ invoiceId, body }) => {
        await queryClient.cancelQueries({
          queryKey: invoicesKeys.detail(invoiceId)
        });
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });
        await queryClient.cancelQueries({ queryKey: patientsKeys.lists() });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        await queryClient.cancelQueries({ queryKey: treasuryKeys.all });

        const previousDetail = queryClient.getQueryData<InvoiceResponse>(
          invoicesKeys.detail(invoiceId)
        );
        const previousLists = saveAllListQueries(queryClient);
        const previousPatientLists = saveAllPatientListQueries(queryClient);
        const previousTreatmentPlanLists =
          saveAllTreatmentPlanListQueries(queryClient);
        const treasuryContext = saveTreasuryQueries(queryClient);
        const patientId = previousDetail?.patientId;
        const treatmentPlanId = previousDetail?.treatmentPlanId;
        const previousTreatmentPlanDetail = treatmentPlanId
          ? queryClient.getQueryData<TreatmentPlanResponse>(
              treatmentPlansKeys.detail(treatmentPlanId)
            )
          : undefined;
        const optimisticPaymentId = crypto.randomUUID();
        const optimisticPayment = {
          id: optimisticPaymentId,
          invoiceId,
          organizationId: previousDetail?.organizationId ?? '',
          paymentNumber: (previousDetail?.payments?.length ?? 0) + 1,
          amount: body.amount,
          paymentMethod: body.paymentMethod,
          reference: body.reference ?? null,
          receivedAt: body.receivedAt ?? new Date().toISOString(),
          notes: body.notes ?? null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        if (previousDetail) {
          const newPaidAmount = previousDetail.paidAmount + body.amount;
          const newBalance = previousDetail.totalAmount - newPaidAmount;
          const newStatus =
            newPaidAmount >= previousDetail.totalAmount
              ? 'paid'
              : newPaidAmount > 0
                ? 'partial'
                : previousDetail.status;
          queryClient.setQueryData<InvoiceResponse>(
            invoicesKeys.detail(invoiceId),
            {
              ...previousDetail,
              paidAmount: newPaidAmount,
              balance: newBalance,
              status: newStatus,
              payments: [...(previousDetail.payments ?? []), optimisticPayment],
              updatedAt: new Date().toISOString()
            }
          );
        }

        queryClient.setQueriesData<InvoiceListResponse>(
          { queryKey: invoicesKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) => {
                if (item.id !== invoiceId) return item;
                const newPaidAmount = item.paidAmount + body.amount;
                const newBalance = item.totalAmount - newPaidAmount;
                const newStatus =
                  newPaidAmount >= item.totalAmount
                    ? 'paid'
                    : newPaidAmount > 0
                      ? 'partial'
                      : item.status;
                return {
                  ...item,
                  paidAmount: newPaidAmount,
                  balance: newBalance,
                  status: newStatus as typeof item.status,
                  updatedAt: new Date().toISOString()
                };
              })
            };
          }
        );
        if (patientId) {
          queryClient.setQueriesData<PatientListResponse>(
            { queryKey: patientsKeys.lists() },
            (old) => {
              if (!old) return old;
              return {
                ...old,
                data: old.data.map((patient) => {
                  if (patient.id !== patientId) return patient;
                  const patientWithFinancials = patient as typeof patient & {
                    totalPaid?: number;
                    totalUnpaid?: number;
                  };
                  return {
                    ...patient,
                    totalPaid:
                      (patientWithFinancials.totalPaid ?? 0) + body.amount,
                    totalUnpaid: Math.max(
                      0,
                      (patientWithFinancials.totalUnpaid ?? 0) - body.amount
                    )
                  };
                })
              };
            }
          );
        }
        if (treatmentPlanId && previousDetail) {
          const newPaidAmount = previousDetail.paidAmount + body.amount;
          const newStatus =
            newPaidAmount >= previousDetail.totalAmount
              ? 'paid'
              : newPaidAmount > 0
                ? 'partial'
                : 'pending';
          queryClient.setQueriesData<TreatmentPlanListResponse>(
            { queryKey: treatmentPlansKeys.lists() },
            (old) => {
              if (!old) return old;
              return {
                ...old,
                data: old.data.map((plan) => {
                  if (plan.id !== treatmentPlanId) return plan;
                  return {
                    ...plan,
                    totalPaid: (plan.totalPaid ?? 0) + body.amount,
                    invoice: plan.invoice
                      ? {
                          ...plan.invoice,
                          status: newStatus as 'pending' | 'partial' | 'paid'
                        }
                      : plan.invoice
                  };
                })
              };
            }
          );
          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            (old) => {
              if (!old) return old;
              const updatedProcedures = old.procedures
                ? distributePaymentToProcedures(old.procedures, body.amount)
                : undefined;
              return {
                ...old,
                totalPaid: (old.totalPaid ?? 0) + body.amount,
                procedures: updatedProcedures
              };
            }
          );
        }
        const dentists = getDentistsFromCache(queryClient);
        const procedures = getProceduresFromInvoice(
          previousDetail,
          previousTreatmentPlanLists,
          previousDetail?.paidAmount ?? 0
        );
        const distributions = calculatePaymentDistribution(
          body.amount,
          procedures,
          dentists
        );
        if (distributions.length > 0) {
          let invoiceNumber = previousDetail?.invoiceNumber ?? '';
          let patientName = '';
          if (!invoiceNumber) {
            for (const [, listData] of previousLists) {
              const foundInvoice = listData.data.find(
                (inv) => inv.id === invoiceId
              );
              if (foundInvoice) {
                invoiceNumber = foundInvoice.invoiceNumber;
                if (foundInvoice.patient) {
                  patientName =
                    `${foundInvoice.patient.firstName} ${foundInvoice.patient.lastName}`.trim();
                }
                break;
              }
            }
          }
          if (!patientName && previousDetail?.patient) {
            patientName =
              `${previousDetail.patient.firstName} ${previousDetail.patient.lastName}`.trim();
          }
          const paymentData: OptimisticPaymentData = {
            paymentId: optimisticPaymentId,
            invoiceId,
            invoiceNumber,
            patientName,
            totalAmount: body.amount,
            distributions
          };
          optimisticallyUpdateTreasury(queryClient, paymentData);
        }
        return {
          previousDetail,
          previousLists,
          previousPatientLists,
          previousTreatmentPlanLists,
          previousTreatmentPlanDetail,
          treasuryContext,
          patientId,
          treatmentPlanId,
          paymentAmount: body.amount
        };
      },
      onError: (error, variables, context) => {
        onErrorInvoice(queryClient, variables.invoiceId, context);
        if (context?.previousPatientLists) {
          for (const [keyStr, data] of context.previousPatientLists) {
            queryClient.setQueryData(JSON.parse(keyStr), data);
          }
        }
        if (context?.previousTreatmentPlanLists) {
          for (const [keyStr, data] of context.previousTreatmentPlanLists) {
            queryClient.setQueryData(JSON.parse(keyStr), data);
          }
        }
        if (context?.previousTreatmentPlanDetail && context?.treatmentPlanId) {
          queryClient.setQueryData(
            treatmentPlansKeys.detail(context.treatmentPlanId),
            context.previousTreatmentPlanDetail
          );
        }
        restoreTreasuryQueries(queryClient, context?.treasuryContext);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvoice(queryClient, variables.invoiceId);
        if (context?.treatmentPlanId) {
          queryClient.invalidateQueries({
            queryKey: treatmentPlansKeys.detail(context.treatmentPlanId)
          });
        }
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        invalidateTreasuryQueries(queryClient);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteInvoicePayment: (
    options?: MutationCallbacks<
      void,
      { invoiceId: string; paymentId: string },
      ExtendedInvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      void,
      Error,
      { invoiceId: string; paymentId: string },
      ExtendedInvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.deletePayment,
      mutationFn: async ({ invoiceId, paymentId }) => {
        await functions.deleteInvoicePayment(invoiceId, paymentId);
      },
      onMutate: async ({ invoiceId, paymentId }) => {
        await queryClient.cancelQueries({
          queryKey: invoicesKeys.detail(invoiceId)
        });
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });
        await queryClient.cancelQueries({ queryKey: patientsKeys.lists() });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });
        await queryClient.cancelQueries({ queryKey: treasuryKeys.all });

        const previousDetail = queryClient.getQueryData<InvoiceResponse>(
          invoicesKeys.detail(invoiceId)
        );
        const previousLists = saveAllListQueries(queryClient);
        const previousPatientLists = saveAllPatientListQueries(queryClient);
        const previousTreatmentPlanLists =
          saveAllTreatmentPlanListQueries(queryClient);
        const treasuryContext = saveTreasuryQueries(queryClient);
        const patientId = previousDetail?.patientId;
        const treatmentPlanId = previousDetail?.treatmentPlanId;
        let paymentAmount = 0;

        if (previousDetail?.payments) {
          const paymentToDelete = previousDetail.payments.find(
            (p) => p.id === paymentId
          );
          if (paymentToDelete) {
            paymentAmount = paymentToDelete.amount;
            const newPaidAmount =
              previousDetail.paidAmount - paymentToDelete.amount;
            const newBalance = previousDetail.totalAmount - newPaidAmount;
            const newStatus =
              newPaidAmount === 0
                ? 'pending'
                : newPaidAmount < previousDetail.totalAmount
                  ? 'partial'
                  : 'paid';
            queryClient.setQueryData<InvoiceResponse>(
              invoicesKeys.detail(invoiceId),
              {
                ...previousDetail,
                paidAmount: newPaidAmount,
                balance: newBalance,
                status: newStatus,
                payments: previousDetail.payments.filter(
                  (p) => p.id !== paymentId
                ),
                updatedAt: new Date().toISOString()
              }
            );
            queryClient.setQueriesData<InvoiceListResponse>(
              { queryKey: invoicesKeys.lists() },
              (old) => {
                if (!old) return old;
                return {
                  ...old,
                  data: old.data.map((item) => {
                    if (item.id !== invoiceId) return item;
                    return {
                      ...item,
                      paidAmount: newPaidAmount,
                      balance: newBalance,
                      status: newStatus as typeof item.status,
                      updatedAt: new Date().toISOString()
                    };
                  })
                };
              }
            );
            if (patientId) {
              queryClient.setQueriesData<PatientListResponse>(
                { queryKey: patientsKeys.lists() },
                (old) => {
                  if (!old) return old;
                  return {
                    ...old,
                    data: old.data.map((patient) => {
                      if (patient.id !== patientId) return patient;
                      const patientWithFinancials =
                        patient as typeof patient & {
                          totalPaid?: number;
                          totalUnpaid?: number;
                        };
                      return {
                        ...patient,
                        totalPaid: Math.max(
                          0,
                          (patientWithFinancials.totalPaid ?? 0) - paymentAmount
                        ),
                        totalUnpaid:
                          (patientWithFinancials.totalUnpaid ?? 0) +
                          paymentAmount
                      };
                    })
                  };
                }
              );
            }
            if (treatmentPlanId) {
              queryClient.setQueriesData<TreatmentPlanListResponse>(
                { queryKey: treatmentPlansKeys.lists() },
                (old) => {
                  if (!old) return old;
                  return {
                    ...old,
                    data: old.data.map((plan) => {
                      if (plan.id !== treatmentPlanId) return plan;
                      return {
                        ...plan,
                        totalPaid: Math.max(
                          0,
                          (plan.totalPaid ?? 0) - paymentAmount
                        ),
                        invoice: plan.invoice
                          ? {
                              ...plan.invoice,
                              status: newStatus as
                                | 'pending'
                                | 'partial'
                                | 'paid'
                            }
                          : plan.invoice
                      };
                    })
                  };
                }
              );
            }
          }
        }
        return {
          previousDetail,
          previousLists,
          previousPatientLists,
          previousTreatmentPlanLists,
          treasuryContext,
          patientId,
          treatmentPlanId,
          paymentAmount
        };
      },
      onError: (error, variables, context) => {
        onErrorInvoice(queryClient, variables.invoiceId, context);
        if (context?.previousPatientLists) {
          for (const [keyStr, data] of context.previousPatientLists) {
            queryClient.setQueryData(JSON.parse(keyStr), data);
          }
        }
        if (context?.previousTreatmentPlanLists) {
          for (const [keyStr, data] of context.previousTreatmentPlanLists) {
            queryClient.setQueryData(JSON.parse(keyStr), data);
          }
        }
        restoreTreasuryQueries(queryClient, context?.treasuryContext);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvoice(queryClient, variables.invoiceId);
        if (context?.treatmentPlanId) {
          queryClient.invalidateQueries({
            queryKey: treatmentPlansKeys.detail(context.treatmentPlanId)
          });
        }
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        invalidateTreasuryQueries(queryClient);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteInvoice: (
    options?: MutationCallbacks<void, string, InvoiceOptimisticContext>
  ) => {
    const queryClient = useQueryClient();
    return useMutation<void, Error, string, InvoiceOptimisticContext>({
      mutationKey: invoicesKeys.delete,
      mutationFn: async (invoiceId: string) => {
        await functions.deleteInvoice(invoiceId);
      },
      onMutate: async (invoiceId) => {
        const context = await onMutateDeleteInvoice(queryClient, invoiceId);
        await options?.onMutate?.(invoiceId);
        return context;
      },
      onError: (error, invoiceId, context) => {
        onErrorInvoice(queryClient, invoiceId, context);
        options?.onError?.(error, invoiceId, context);
      },
      onSettled: (data, error, invoiceId, context) => {
        onSettledInvoice(queryClient, invoiceId);
        queryClient.removeQueries({ queryKey: invoicesKeys.detail(invoiceId) });
        options?.onSettled?.(data, error, invoiceId, context);
      },
      onSuccess: (data, invoiceId, context) => {
        options?.onSuccess?.(data, invoiceId, context);
      }
    });
  }
};

export const hooks = invoices;
