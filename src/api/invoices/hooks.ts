import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useQuery as useConvexQuery } from 'convex/react';
import type { MutationCallbacks } from '../common/types';
import { dashboardKeys } from '../dashboard/keys';
import { patientsKeys } from '../patients/keys';
import { treatmentPlansKeys } from '../treatment-plans/keys';
import { treasuryKeys } from '../treasury/keys';
import { visitsKeys } from '../visits/keys';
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
import type { DentistContext } from '@/api/invoices/cache-utils';

type CreateInvoiceVariables = CreateInvoiceRequest & {
  procedures?: InvoiceProcedure[];
  totalDurationMinutes?: number;
};

interface DeleteInvoiceVariables {
  dentistContext?: DentistContext;
  invoiceId: string;
  patientId?: null | string;
  treatmentPlanId?: null | string;
  visitId?: null | string;
}

function useActiveClinicId() {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useConvexQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  return {
    activeClinicId: activeClinic?.id ?? null,
    isLoading: !convexAuthedQuerySkip && activeClinic === undefined,
    shouldSkip: convexAuthedQuerySkip
  };
}

async function invalidateInvoiceDependencies(
  queryClient: ReturnType<typeof useQueryClient>,
  invoiceId?: string
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: invoicesKeys.all }),
    queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
    queryClient.invalidateQueries({ queryKey: patientsKeys.all }),
    queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all }),
    queryClient.invalidateQueries({ queryKey: treasuryKeys.all }),
    queryClient.invalidateQueries({ queryKey: visitsKeys.all }),
    invoiceId
      ? queryClient.invalidateQueries({
          queryKey: invoicesKeys.detail(invoiceId)
        })
      : Promise.resolve()
  ]);
}

export const hooks = {
  useGetInvoices: (
    params?: GetInvoicesQueryParams,
    options?: InvoicesQueryOptions<
      Awaited<ReturnType<typeof functions.getInvoices>>
    >
  ) => {
    const activeClinic = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getInvoices>> | undefined
    >(undefined);
    const enabled = options?.enabled ?? true;
    const queryArgs = useMemo(() => {
      if (!enabled || activeClinic.shouldSkip || !activeClinic.activeClinicId) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinic.activeClinicId,
        filter: params?.filter,
        limit: params?.limit,
        page: params?.page,
        patientId: params?.patientId,
        search: params?.search,
        sortBy: params?.sortBy,
        sortOrder: params?.sortOrder,
        status: params?.status
      };
    }, [
      activeClinic.activeClinicId,
      activeClinic.shouldSkip,
      enabled,
      params?.filter,
      params?.limit,
      params?.page,
      params?.patientId,
      params?.search,
      params?.sortBy,
      params?.sortOrder,
      params?.status
    ]);
    const query = useConvexQuery(convexApi.invoices.listDetailedPage, queryArgs);

    if (query !== undefined) {
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getInvoices>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getInvoices>>)
        : shouldUsePlaceholder && activeClinic.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinic.isLoading ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getInvoices(params)
      })
    };
  },

  useGetInvoice: (
    invoiceId: string,
    options?: InvoicesQueryOptions<
      Awaited<ReturnType<typeof functions.getInvoice>>
    >
  ) => {
    const activeClinic = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getInvoice>> | undefined
    >(undefined);
    const enabled = (options?.enabled ?? true) && !!invoiceId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinic.shouldSkip ||
        !activeClinic.activeClinicId ||
        !invoiceId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinic.activeClinicId,
        invoiceId
      };
    }, [
      activeClinic.activeClinicId,
      activeClinic.shouldSkip,
      enabled,
      invoiceId
    ]);
    const query = useConvexQuery(convexApi.invoices.getDetailed, queryArgs);

    if (query !== undefined) {
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getInvoice>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getInvoice>>)
        : shouldUsePlaceholder && activeClinic.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinic.isLoading ||
        (queryArgs !== 'skip' && query === undefined && data === undefined));

    return {
      data,
      error: null,
      isError: false,
      isFetching: isLoading,
      isLoading,
      isPending: isLoading,
      refetch: async () => ({
        data: await functions.getInvoice(invoiceId)
      })
    };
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
        return await options?.onMutate?.(variables);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: async (data, variables, context) => {
        await invalidateInvoiceDependencies(queryClient, data.id);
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
        return await options?.onMutate?.(variables);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: async (data, variables, context) => {
        await invalidateInvoiceDependencies(queryClient, variables.invoiceId);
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
        return await options?.onMutate?.(invoiceId);
      },
      onError: (error, invoiceId, context) => {
        options?.onError?.(error, invoiceId, context);
      },
      onSettled: (data, error, invoiceId, context) => {
        options?.onSettled?.(data, error, invoiceId, context);
      },
      onSuccess: async (data, invoiceId, context) => {
        await invalidateInvoiceDependencies(queryClient, invoiceId);
        options?.onSuccess?.(data, invoiceId, context);
      }
    });
  },

  useCancelInvoice: (
    options?: MutationCallbacks<
      CancelInvoiceResponse,
      string,
      unknown
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<CancelInvoiceResponse, Error, string, unknown>({
      mutationKey: invoicesKeys.cancel,
      mutationFn: (invoiceId) => functions.cancelInvoice(invoiceId),
      onMutate: async (invoiceId) => {
        return await options?.onMutate?.(invoiceId);
      },
      onError: (error, invoiceId, context) => {
        options?.onError?.(error, invoiceId, context);
      },
      onSettled: (data, error, invoiceId, context) => {
        options?.onSettled?.(data, error, invoiceId, context);
      },
      onSuccess: async (data, invoiceId, context) => {
        await invalidateInvoiceDependencies(queryClient, invoiceId);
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
      unknown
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
      unknown
    >({
      mutationKey: invoicesKeys.addPayment,
      mutationFn: ({ invoiceId, body }) =>
        functions.addInvoicePayment(invoiceId, body),
      onMutate: async (variables) => {
        return await options?.onMutate?.(variables);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: async (data, variables, context) => {
        await invalidateInvoiceDependencies(queryClient, variables.invoiceId);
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
      unknown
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
      unknown
    >({
      mutationKey: invoicesKeys.updatePayment,
      mutationFn: ({ invoiceId, paymentId, body }) =>
        functions.updateInvoicePayment(invoiceId, paymentId, body),
      onMutate: async (variables) => {
        return await options?.onMutate?.(variables);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: async (data, variables, context) => {
        await invalidateInvoiceDependencies(queryClient, variables.invoiceId);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteInvoicePayment: (
    options?: MutationCallbacks<
      void,
      { invoiceId: string; paymentId: string },
      unknown
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<void, Error, { invoiceId: string; paymentId: string }, unknown>({
      mutationKey: invoicesKeys.deletePayment,
      mutationFn: async ({ invoiceId, paymentId }) => {
        await functions.deleteInvoicePayment(invoiceId, paymentId);
      },
      onMutate: async (variables) => {
        return await options?.onMutate?.(variables);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: async (data, variables, context) => {
        await invalidateInvoiceDependencies(queryClient, variables.invoiceId);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteInvoice: (
    options?: MutationCallbacks<
      void,
      DeleteInvoiceVariables,
      unknown
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<void, Error, DeleteInvoiceVariables, unknown>({
      mutationKey: invoicesKeys.delete,
      mutationFn: async (variables: DeleteInvoiceVariables) => {
        await functions.deleteInvoice(variables.invoiceId);
      },
      onMutate: async (variables) => {
        return await options?.onMutate?.(variables);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: async (data, variables, context) => {
        await invalidateInvoiceDependencies(queryClient, variables.invoiceId);
        queryClient.removeQueries({
          queryKey: invoicesKeys.detail(variables.invoiceId)
        });
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const invoices = hooks;
