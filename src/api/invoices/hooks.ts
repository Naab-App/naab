import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
  type AddPaymentOptimisticContext,
  type CancelInvoiceOptimisticContext,
  type DeleteInvoiceOptimisticContext,
  type DeleteInvoiceVariables,
  type DeletePaymentOptimisticContext,
  type DentistContext,
  type UpdatePaymentOptimisticContext,
  onErrorAddPayment,
  onErrorCancelInvoice,
  onErrorDeleteInvoiceWithVisit,
  onErrorDeletePayment,
  onErrorUpdatePayment,
  onMutateAddPayment,
  onMutateCancelInvoice,
  onMutateDeleteInvoiceWithVisit,
  onMutateDeletePayment,
  onMutateUpdatePayment,
  onSettledDeleteInvoiceWithVisit,
  onSettledInvoice,
  onSettledAddPayment,
  onSuccessAddPayment,
  setInvoiceFromResponse,
  upsertInvoiceInCaches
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
  InvoiceResponse,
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
    const queryClient = useQueryClient();
    const { placeholderData, ...queryOptions } = options ?? {};

    return useQuery({
      queryKey: invoicesKeys.list(params),
      queryFn: () => functions.getInvoices(params),
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        invoicesKeys.lists(),
        placeholderData
      ),
      ...queryOptions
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
        upsertInvoiceInCaches(queryClient, data as InvoiceResponse);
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
        setInvoiceFromResponse(
          queryClient,
          variables.invoiceId,
          data as InvoiceResponse
        );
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
        setInvoiceFromResponse(queryClient, invoiceId, data as InvoiceResponse);
        options?.onSuccess?.(data, invoiceId, context);
      }
    });
  },

  useCancelInvoice: (
    options?: MutationCallbacks<
      CancelInvoiceResponse,
      string,
      CancelInvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CancelInvoiceResponse,
      Error,
      string,
      CancelInvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.cancel,
      mutationFn: functions.cancelInvoice,
      onMutate: async (invoiceId) => {
        const context = await onMutateCancelInvoice(queryClient, invoiceId);
        await options?.onMutate?.(invoiceId);

        return context;
      },
      onError: (error, invoiceId, context) => {
        onErrorCancelInvoice(queryClient, invoiceId, context);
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
        const context = await onMutateAddPayment(
          queryClient,
          variables.invoiceId,
          variables.body,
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
        onSettledAddPayment(queryClient, error, context);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        onSuccessAddPayment(queryClient, variables.invoiceId, data, context);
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
      UpdatePaymentOptimisticContext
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
      UpdatePaymentOptimisticContext
    >({
      mutationKey: invoicesKeys.updatePayment,
      mutationFn: ({ invoiceId, paymentId, body }) =>
        functions.updateInvoicePayment(invoiceId, paymentId, body),
      onMutate: async (variables) => {
        const newAmount = parseFloat(String(variables.body.amount));
        const context = await onMutateUpdatePayment(
          queryClient,
          variables.invoiceId,
          variables.paymentId,
          newAmount
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorUpdatePayment(queryClient, variables.invoiceId, context);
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

  useDeleteInvoicePayment: (
    options?: MutationCallbacks<
      void,
      { invoiceId: string; paymentId: string },
      DeletePaymentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      { invoiceId: string; paymentId: string },
      DeletePaymentOptimisticContext
    >({
      mutationKey: invoicesKeys.deletePayment,
      mutationFn: async ({ invoiceId, paymentId }) => {
        await functions.deleteInvoicePayment(invoiceId, paymentId);
      },
      onMutate: async (variables) => {
        const context = await onMutateDeletePayment(
          queryClient,
          variables.invoiceId,
          variables.paymentId
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorDeletePayment(queryClient, variables.invoiceId, context);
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

  useDeleteInvoice: (
    options?: MutationCallbacks<
      void,
      DeleteInvoiceVariables,
      DeleteInvoiceOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      DeleteInvoiceVariables,
      DeleteInvoiceOptimisticContext
    >({
      mutationKey: invoicesKeys.delete,
      mutationFn: async (variables: DeleteInvoiceVariables) => {
        await functions.deleteInvoice(variables.invoiceId);
      },
      onMutate: async (variables) => {
        const context = await onMutateDeleteInvoiceWithVisit(
          queryClient,
          variables
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorDeleteInvoiceWithVisit(queryClient, variables, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledDeleteInvoiceWithVisit(queryClient, variables);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const invoices = hooks;
