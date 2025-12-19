import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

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
  IssueInvoiceResponse,
  UpdateInvoiceRequest,
  UpdateInvoiceResponse
} from './types';

export const invoices = {
  useGetInvoices: (
    params?: GetInvoicesQueryParams,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getInvoicesFn>>, Error>
  ) => {
    return useQuery({
      queryKey: invoicesKeys.list(params),
      queryFn: () => getInvoicesFn(params),
      ...options
    });
  },

  useGetInvoice: (
    invoiceId: string,
    options?: UseQueryOptions<Awaited<ReturnType<typeof getInvoiceFn>>, Error>
  ) => {
    return useQuery({
      queryKey: invoicesKeys.detail(invoiceId),
      queryFn: () => getInvoiceFn(invoiceId),
      enabled: !!invoiceId,
      ...options
    });
  },

  useCreateInvoice: (
    options?: UseMutationOptions<CreateInvoiceResponse, Error, CreateInvoiceRequest>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: invoicesKeys.create,
      mutationFn: createInvoiceFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdateInvoice: (
    options?: UseMutationOptions<
      UpdateInvoiceResponse,
      Error,
      { invoiceId: string; body: UpdateInvoiceRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: invoicesKeys.update,
      mutationFn: ({ invoiceId, body }) => updateInvoiceFn(invoiceId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.detail(variables.invoiceId)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useIssueInvoice: (
    options?: UseMutationOptions<IssueInvoiceResponse, Error, string>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: invoicesKeys.issue,
      mutationFn: issueInvoiceFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.detail(variables) });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useCancelInvoice: (
    options?: UseMutationOptions<CancelInvoiceResponse, Error, string>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: invoicesKeys.cancel,
      mutationFn: cancelInvoiceFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.detail(variables) });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useAddInvoicePayment: (
    options?: UseMutationOptions<
      AddInvoicePaymentResponse,
      Error,
      { invoiceId: string; body: AddInvoicePaymentRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: invoicesKeys.addPayment,
      mutationFn: ({ invoiceId, body }) => addInvoicePaymentFn(invoiceId, body),
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.detail(variables.invoiceId)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteInvoicePayment: (
    options?: UseMutationOptions<
      void,
      Error,
      { invoiceId: string; paymentId: string }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: invoicesKeys.deletePayment,
      mutationFn: async ({ invoiceId, paymentId }) => {
        await deleteInvoicePaymentFn(invoiceId, paymentId);
      },
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.detail(variables.invoiceId)
        });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  }
};


