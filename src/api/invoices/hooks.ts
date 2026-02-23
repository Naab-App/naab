import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import {
  type AddPaymentOptimisticContext,
  type DentistContext,
  type InvoiceOptimisticContext,
  onErrorAddPayment,
  onErrorInvoice,
  onMutateAddPayment,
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
  InvoiceProcedure,
  InvoicesQueryOptions,
  IssueInvoiceResponse,
  UpdateInvoicePaymentRequest,
  UpdateInvoicePaymentResponse,
  UpdateInvoiceRequest,
  UpdateInvoiceResponse
} from './types';

type CreateInvoiceVariables = CreateInvoiceRequest & {
  procedures?: InvoiceProcedure[];
  totalDurationMinutes?: number;
};

export const hooks = {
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
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateInvoiceResponse,
      Error,
      CreateInvoiceVariables,
      void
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
        await options?.onMutate?.(variables);

        return undefined;
      },
      onError: (error, variables, context) => {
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
      undefined
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UpdateInvoiceResponse,
      Error,
      { invoiceId: string; body: UpdateInvoiceRequest },
      undefined
    >({
      mutationKey: invoicesKeys.update,
      mutationFn: ({ invoiceId, body }) =>
        functions.updateInvoice(invoiceId, body),
      onMutate: async (variables) => {
        await options?.onMutate?.(variables);

        return undefined;
      },
      onError: (error, variables, context) => {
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
    options?: MutationCallbacks<IssueInvoiceResponse, string, undefined>
  ) => {
    const queryClient = useQueryClient();

    return useMutation<IssueInvoiceResponse, Error, string, undefined>({
      mutationKey: invoicesKeys.issue,
      mutationFn: functions.issueInvoice,
      onMutate: async (invoiceId) => {
        await options?.onMutate?.(invoiceId);

        return undefined;
      },
      onError: (error, invoiceId, context) => {
        options?.onError?.(error, invoiceId, context);
      },
      onSettled: (data, error, invoiceId, context) => {
        onSettledInvoice(queryClient, invoiceId);
        options?.onSettled?.(data, error, invoiceId, context);
      },
      onSuccess: (data, invoiceId, context) => {
        options?.onSuccess?.(data, invoiceId, context);
      }
    });
  },

  useCancelInvoice: (
    options?: MutationCallbacks<CancelInvoiceResponse, string, undefined>
  ) => {
    const queryClient = useQueryClient();

    return useMutation<CancelInvoiceResponse, Error, string, undefined>({
      mutationKey: invoicesKeys.cancel,
      mutationFn: functions.cancelInvoice,
      onMutate: async (invoiceId) => {
        await options?.onMutate?.(invoiceId);

        return undefined;
      },
      onError: (error, invoiceId, context) => {
        options?.onError?.(error, invoiceId, context);
      },
      onSettled: (data, error, invoiceId, context) => {
        onSettledInvoice(queryClient, invoiceId);
        options?.onSettled?.(data, error, invoiceId, context);
      },
      onSuccess: (data, invoiceId, context) => {
        options?.onSuccess?.(data, invoiceId, context);
      }
    });
  },

  useAddInvoicePayment: (
    options?: MutationCallbacks<
      AddInvoicePaymentResponse,
      {
        invoiceId: string;
        body: AddInvoicePaymentRequest;
        dentistContext?: DentistContext;
      },
      AddPaymentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      AddInvoicePaymentResponse,
      Error,
      {
        invoiceId: string;
        body: AddInvoicePaymentRequest;
        dentistContext?: DentistContext;
      },
      AddPaymentOptimisticContext
    >({
      mutationKey: invoicesKeys.addPayment,
      mutationFn: ({ invoiceId, body }) =>
        functions.addInvoicePayment(invoiceId, body),
      onMutate: async (variables) => {
        const paymentAmount = parseFloat(String(variables.body.amount));
        const context = await onMutateAddPayment(
          queryClient,
          variables.invoiceId,
          paymentAmount,
          variables.dentistContext
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorAddPayment(queryClient, variables.invoiceId, context);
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

  useUpdateInvoicePayment: (
    options?: MutationCallbacks<
      UpdateInvoicePaymentResponse,
      {
        invoiceId: string;
        paymentId: string;
        body: UpdateInvoicePaymentRequest;
      },
      undefined
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UpdateInvoicePaymentResponse,
      Error,
      {
        invoiceId: string;
        paymentId: string;
        body: UpdateInvoicePaymentRequest;
      },
      undefined
    >({
      mutationKey: invoicesKeys.updatePayment,
      mutationFn: ({ invoiceId, paymentId, body }) =>
        functions.updateInvoicePayment(invoiceId, paymentId, body),
      onMutate: async (variables) => {
        await options?.onMutate?.(variables);

        return undefined;
      },
      onError: (error, variables, context) => {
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
      undefined
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      { invoiceId: string; paymentId: string },
      undefined
    >({
      mutationKey: invoicesKeys.deletePayment,
      mutationFn: async ({ invoiceId, paymentId }) => {
        await functions.deleteInvoicePayment(invoiceId, paymentId);
      },
      onMutate: async (variables) => {
        await options?.onMutate?.(variables);

        return undefined;
      },
      onError: (error, variables, context) => {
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

export const invoices = hooks;
