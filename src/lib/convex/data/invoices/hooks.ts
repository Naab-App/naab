import { api as convexApi } from '@/lib/convex/api';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import type {
  AddInvoicePaymentRequest,
  AddInvoicePaymentResponse,
  CreateInvoiceRequest,
  CreateInvoiceResponse,
  DeleteInvoiceRequest,
  DeleteInvoicePaymentResponse,
  DeleteInvoiceResponse,
  GetInvoicesQueryParams,
  InvoicesQueryOptions,
  UpdateInvoiceBillingPatientRequest,
  UpdateInvoiceBillingPatientResponse,
  UpdateInvoicePaymentRequest,
  UpdateInvoicePaymentResponse
} from '@/lib/convex/data/invoices/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

function parseAmount(value: number | string) {
  const parsed =
    typeof value === 'number' ? value : Number.parseFloat(String(value));

  if (!Number.isFinite(parsed)) {
    throw new Error('Invalid invoice amount');
  }

  return parsed;
}

function mapPaymentMethod(
  method: AddInvoicePaymentRequest['paymentMethod']
): 'bank_transfer' | 'card' | 'cash' | 'credit' {
  switch (method) {
    case 'bank_transfer':
      return 'bank_transfer';
    case 'credit':
      return 'credit';
    case 'credit_card':
      return 'card';
    case 'cash':
    case null:
    case undefined:
    default:
      return 'cash';
  }
}

export const hooks = {
  useGetInvoice: (invoiceId: string, options?: InvoicesQueryOptions) => {
    const isEnabled = !!invoiceId && (options?.enabled ?? true);
    const query = useQuery({
      ...invoiceQueries.detail(invoiceId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetInvoices: (
    params?: GetInvoicesQueryParams,
    options?: InvoicesQueryOptions
  ) => {
    const query = useQuery({
      ...invoiceQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useCreateInvoice: (
    options?: MutationCallbacks<
      CreateInvoiceResponse,
      CreateInvoiceRequest,
      void
    >
  ) => {
    const createInvoice = useConvexMutation(convexApi.invoices.create);

    return useConvexMutationRequest({
      mutation: (body: CreateInvoiceRequest) => createInvoice(body),
      ...options
    });
  },

  useDeleteInvoice: (
    options?: MutationCallbacks<DeleteInvoiceResponse, DeleteInvoiceRequest, void>
  ) => {
    const deleteInvoice = useConvexMutation(convexApi.invoices.remove);

    return useConvexMutationRequest({
      mutation: (body: DeleteInvoiceRequest) => deleteInvoice(body),
      ...options
    });
  },

  useUpdateInvoiceBillingPatient: (
    options?: MutationCallbacks<
      UpdateInvoiceBillingPatientResponse,
      { invoiceId: string; body: UpdateInvoiceBillingPatientRequest },
      void
    >
  ) => {
    const updateBillingPatient = useConvexMutation(
      convexApi.invoices.updateBillingPatient
    );

    return useConvexMutationRequest({
      mutation: ({ invoiceId, body }) =>
        updateBillingPatient({
          invoiceId,
          billingPatientId: body.billingPatientId
        }),
      ...options
    });
  },

  useAddInvoicePayment: (
    options?: MutationCallbacks<
      AddInvoicePaymentResponse,
      { invoiceId: string; body: AddInvoicePaymentRequest },
      void
    >
  ) => {
    const createPayment = useConvexMutation(convexApi.payments.create);

    return useConvexMutationRequest({
      mutation: async ({ invoiceId, body }) => {
        if (!body.paidByPatientId) {
          throw new Error('No payment patient selected');
        }

        return await createPayment({
          invoiceId,
          paidByPatientId: body.paidByPatientId,
          amount: parseAmount(body.amount),
          method: mapPaymentMethod(body.paymentMethod),
          notes: body.notes,
          paidAt: body.receivedAt
            ? new Date(body.receivedAt).getTime()
            : undefined
        });
      },
      ...options
    });
  },

  useUpdateInvoicePayment: (
    options?: MutationCallbacks<
      UpdateInvoicePaymentResponse,
      { paymentId: string; body: UpdateInvoicePaymentRequest },
      void
    >
  ) => {
    const updatePayment = useConvexMutation(convexApi.payments.update);

    return useConvexMutationRequest({
      mutation: async ({ paymentId, body }) => {
        return await updatePayment({
          paymentId,
          amount: parseAmount(body.amount)
        });
      },
      ...options
    });
  },

  useDeleteInvoicePayment: (
    options?: MutationCallbacks<DeleteInvoicePaymentResponse, string, void>
  ) => {
    const deletePayment = useConvexMutation(convexApi.payments.remove);

    return useConvexMutationRequest({
      mutation: (paymentId: string) => deletePayment({ paymentId }),
      ...options
    });
  }
};

export const invoices = hooks;
