import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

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
  InvoiceResponse,
  InvoicesQueryOptions,
  IssueInvoiceResponse,
  UpdateInvoiceRequest,
  UpdateInvoiceResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

/**
 * Saves all list queries matching the invoices lists key to a Map for rollback.
 * Must be called BEFORE any mutations to capture the original state.
 */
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
    options?: UseMutationOptions<
      CreateInvoiceResponse,
      Error,
      CreateInvoiceRequest,
      InvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateInvoiceResponse,
      Error,
      CreateInvoiceRequest,
      InvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.create,
      mutationFn: async (body) => {
        const created = await createInvoiceFn(body);
        if (created.status === 'draft') {
          return issueInvoiceFn(created.id);
        }
        return created;
      },
      onMutate: async (variables) => {
        await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });

        // Save ALL list queries BEFORE mutation
        const previousLists = saveAllListQueries(queryClient);

        // Create optimistic invoice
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
          updatedAt: new Date().toISOString()
        };

        // Update all list caches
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
      onError: (error, variables, onMutateResult, context) => {
        onErrorInvoice(queryClient, undefined, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        onSettledInvoice(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdateInvoice: (
    options?: UseMutationOptions<
      UpdateInvoiceResponse,
      Error,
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

        // Save ALL list queries BEFORE mutation
        const previousLists = saveAllListQueries(queryClient);

        // Update detail cache optimistically
        if (previousDetail) {
          queryClient.setQueryData<InvoiceResponse>(
            invoicesKeys.detail(invoiceId),
            { ...previousDetail, ...body, updatedAt: new Date().toISOString() }
          );
        }

        // Update all list caches optimistically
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
      onError: (error, variables, onMutateResult, context) => {
        onErrorInvoice(queryClient, variables.invoiceId, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        onSettledInvoice(queryClient, variables.invoiceId);
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useIssueInvoice: (
    options?: UseMutationOptions<
      IssueInvoiceResponse,
      Error,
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

        // Save ALL list queries BEFORE mutation
        const previousLists = saveAllListQueries(queryClient);

        // Update detail cache optimistically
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

        // Update all list caches optimistically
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
      onError: (error, variables, onMutateResult, context) => {
        onErrorInvoice(queryClient, variables, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        onSettledInvoice(queryClient, variables);
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useCancelInvoice: (
    options?: UseMutationOptions<
      CancelInvoiceResponse,
      Error,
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

        // Save ALL list queries BEFORE mutation
        const previousLists = saveAllListQueries(queryClient);

        // Update detail cache optimistically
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

        // Update all list caches optimistically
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
      onError: (error, variables, onMutateResult, context) => {
        onErrorInvoice(queryClient, variables, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        onSettledInvoice(queryClient, variables);
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useAddInvoicePayment: (
    options?: UseMutationOptions<
      AddInvoicePaymentResponse,
      Error,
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

        // Save ALL list queries BEFORE mutation
        const previousLists = saveAllListQueries(queryClient);

        // Create optimistic payment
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

        // Update detail cache optimistically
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

        // Update all list caches optimistically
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
      onError: (error, variables, onMutateResult, context) => {
        onErrorInvoice(queryClient, variables.invoiceId, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        onSettledInvoice(queryClient, variables.invoiceId);
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteInvoicePayment: (
    options?: UseMutationOptions<
      void,
      Error,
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

        // Save ALL list queries BEFORE mutation
        const previousLists = saveAllListQueries(queryClient);

        // Update detail cache optimistically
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

            // Update all list caches optimistically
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
      onError: (error, variables, onMutateResult, context) => {
        onErrorInvoice(queryClient, variables.invoiceId, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        onSettledInvoice(queryClient, variables.invoiceId);
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  }
};
