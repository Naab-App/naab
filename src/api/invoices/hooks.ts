import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type InvoiceOptimisticContext,
  onErrorInvoice,
  onSettledInvoice
} from './cache-utils';
import { invoicesKeys } from './keys';
import {
  addInvoicePaymentFn,
  cancelInvoiceFn,
  createInvoiceFn,
  deleteInvoicePaymentFn,
  getInvoiceFn,
  getInvoicesFn,
  issueInvoiceFn,
  updateInvoiceFn
} from './requests';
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

const STALE_TIME = 1000 * 60 * 5;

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

export const invoices = {
  useGetInvoices: (
    params?: GetInvoicesQueryParams,
    options?: InvoicesQueryOptions<Awaited<ReturnType<typeof getInvoicesFn>>>
  ) => {
    return useQuery({
      queryKey: invoicesKeys.list(params),
      queryFn: () => getInvoicesFn(params),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetInvoice: (
    invoiceId: string,
    options?: InvoicesQueryOptions<Awaited<ReturnType<typeof getInvoiceFn>>>
  ) => {
    return useQuery({
      queryKey: invoicesKeys.detail(invoiceId),
      queryFn: () => getInvoiceFn(invoiceId),
      enabled: !!invoiceId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useCreateInvoice: (
    options?: MutationCallbacks<
      CreateInvoiceResponse,
      CreateInvoiceVariables,
      InvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      CreateInvoiceResponse,
      Error,
      CreateInvoiceVariables,
      InvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.create,
      mutationFn: async (variables) => {
        const { procedures, totalDurationMinutes, ...body } = variables;
        const created = await createInvoiceFn(body);
        if (created.status === 'draft') {
          return issueInvoiceFn(created.id);
        }
        return created;
      },
      onMutate: async (variables) => {
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });
        const previousLists = saveAllListQueries(queryClient);
        const derivedDurationMinutes = variables.totalDurationMinutes ?? 0;
        const optimisticInvoice: InvoiceListResponse['data'][number] = {
          id: crypto.randomUUID(),
          invoiceNumber: `INV-${Date.now()}`,
          patientId: variables.patientId,
          treatmentPlanId: variables.treatmentPlanId ?? null,
          organizationId: '',
          title: variables.title,
          status: 'pending',
          totalAmount: variables.totalAmount,
          paidAmount: 0,
          balance: variables.totalAmount,
          dueDate: variables.dueDate ?? null,
          notes: variables.notes ?? null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          procedures: variables.procedures,
          totalDurationMinutes: derivedDurationMinutes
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
        return { previousDetail: undefined, previousLists };
      },
      onError: (error, variables, context) => {
        onErrorInvoice(queryClient, undefined, context);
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
      mutationFn: ({ invoiceId, body }) => updateInvoiceFn(invoiceId, body),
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
      mutationFn: issueInvoiceFn,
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
      InvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      CancelInvoiceResponse,
      Error,
      string,
      InvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.cancel,
      mutationFn: cancelInvoiceFn,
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
              status: 'cancelled',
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

  useAddInvoicePayment: (
    options?: MutationCallbacks<
      AddInvoicePaymentResponse,
      { invoiceId: string; body: AddInvoicePaymentRequest },
      InvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      AddInvoicePaymentResponse,
      Error,
      { invoiceId: string; body: AddInvoicePaymentRequest },
      InvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.addPayment,
      mutationFn: ({ invoiceId, body }) => addInvoicePaymentFn(invoiceId, body),
      onMutate: async ({ invoiceId, body }) => {
        await queryClient.cancelQueries({
          queryKey: invoicesKeys.detail(invoiceId)
        });
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });
        const previousDetail = queryClient.getQueryData<InvoiceResponse>(
          invoicesKeys.detail(invoiceId)
        );
        const previousLists = saveAllListQueries(queryClient);
        const optimisticPayment = {
          id: crypto.randomUUID(),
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

  useDeleteInvoicePayment: (
    options?: MutationCallbacks<
      void,
      { invoiceId: string; paymentId: string },
      InvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation<
      void,
      Error,
      { invoiceId: string; paymentId: string },
      InvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.deletePayment,
      mutationFn: async ({ invoiceId, paymentId }) => {
        await deleteInvoicePaymentFn(invoiceId, paymentId);
      },
      onMutate: async ({ invoiceId, paymentId }) => {
        await queryClient.cancelQueries({
          queryKey: invoicesKeys.detail(invoiceId)
        });
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });
        const previousDetail = queryClient.getQueryData<InvoiceResponse>(
          invoicesKeys.detail(invoiceId)
        );
        const previousLists = saveAllListQueries(queryClient);
        if (previousDetail?.payments) {
          const paymentToDelete = previousDetail.payments.find(
            (p) => p.id === paymentId
          );
          if (paymentToDelete) {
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
          }
        }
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
  }
};
