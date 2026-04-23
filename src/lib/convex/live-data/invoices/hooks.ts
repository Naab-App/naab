import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery as useConvexQuery } from 'convex/react';
import { useAsyncMutation } from '@/lib/convex/mutation-state';
import type { MutationCallbacks } from '../common/types';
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
} from '../common/api-types';

import type { DentistContext } from '@/lib/convex/live-data/invoices/cache-utils';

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
  const activeClinicId = useConvexQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  return {
    activeClinicId: activeClinicId?.id ?? null,
    isLoading: !convexAuthedQuerySkip && activeClinicId === undefined,
    shouldSkip: convexAuthedQuerySkip
  };
}

export const hooks = {
  useGetInvoices: (
    params?: GetInvoicesQueryParams,
    options?: InvoicesQueryOptions<
      Awaited<ReturnType<typeof functions.getInvoices>>
    >
  ) => {
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getInvoices>> | undefined
    >(undefined);
    const enabled = options?.enabled ?? true;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinicId.shouldSkip ||
        !activeClinicId.activeClinicId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinicId.activeClinicId,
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
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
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
    const query = useConvexQuery(
      convexApi.invoices.listDetailedPage,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getInvoices>
      >;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getInvoices>>)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinicId.isLoading ||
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
    const activeClinicId = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getInvoice>> | undefined
    >(undefined);
    const enabled = (options?.enabled ?? true) && !!invoiceId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinicId.shouldSkip ||
        !activeClinicId.activeClinicId ||
        !invoiceId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinicId.activeClinicId,
        invoiceId
      };
    }, [
      activeClinicId.activeClinicId,
      activeClinicId.shouldSkip,
      enabled,
      invoiceId
    ]);
    const query = useConvexQuery(convexApi.invoices.getDetailed, queryArgs);

    if (query !== undefined) {
      previousDataRef.current = query as Awaited<
        ReturnType<typeof functions.getInvoice>
      >;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getInvoice>>)
        : shouldUsePlaceholder && activeClinicId.isLoading
          ? previousDataRef.current
          : undefined;
    const isLoading =
      enabled &&
      (activeClinicId.isLoading ||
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
    return useAsyncMutation<
      CreateInvoiceResponse,
      Error,
      CreateInvoiceVariables,
      void
    >({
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
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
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
    return useAsyncMutation<
      UpdateInvoiceResponse,
      Error,
      { invoiceId: string; body: UpdateInvoiceRequest },
      undefined
    >({
      mutationFn: ({ invoiceId, body }) =>
        functions.updateInvoice(invoiceId, body),
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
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
    return useAsyncMutation<IssueInvoiceResponse, Error, string, undefined>({
      mutationFn: functions.issueInvoice,
      onError: (error, invoiceId, context) => {
        options?.onError?.(error, invoiceId, context);
      },
      onSettled: (data, error, invoiceId, context) => {
        options?.onSettled?.(data, error, invoiceId, context);
      },
      onSuccess: (data, invoiceId, context) => {
        options?.onSuccess?.(data, invoiceId, context);
      }
    });
  },

  useCancelInvoice: (
    options?: MutationCallbacks<CancelInvoiceResponse, string, unknown>
  ) => {
    return useAsyncMutation<CancelInvoiceResponse, Error, string, unknown>({
      mutationFn: (invoiceId) => functions.cancelInvoice(invoiceId),
      onError: (error, invoiceId, context) => {
        options?.onError?.(error, invoiceId, context);
      },
      onSettled: (data, error, invoiceId, context) => {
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
      unknown
    >
  ) => {
    return useAsyncMutation<
      AddInvoicePaymentResponse,
      Error,
      {
        invoiceId: string;
        body: AddInvoicePaymentRequest;
        dentistContext?: DentistContext;
      },
      unknown
    >({
      mutationFn: ({ invoiceId, body }) =>
        functions.addInvoicePayment(invoiceId, body),
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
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
      unknown
    >
  ) => {
    return useAsyncMutation<
      UpdateInvoicePaymentResponse,
      Error,
      {
        invoiceId: string;
        paymentId: string;
        body: UpdateInvoicePaymentRequest;
      },
      unknown
    >({
      mutationFn: ({ invoiceId, paymentId, body }) =>
        functions.updateInvoicePayment(invoiceId, paymentId, body),
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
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
      unknown
    >
  ) => {
    return useAsyncMutation<
      void,
      Error,
      { invoiceId: string; paymentId: string },
      unknown
    >({
      mutationFn: async ({ invoiceId, paymentId }) => {
        await functions.deleteInvoicePayment(invoiceId, paymentId);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteInvoice: (
    options?: MutationCallbacks<void, DeleteInvoiceVariables, unknown>
  ) => {
    return useAsyncMutation<void, Error, DeleteInvoiceVariables, unknown>({
      mutationFn: async (variables: DeleteInvoiceVariables) => {
        await functions.deleteInvoice(variables.invoiceId);
      },
      onError: (error, variables, context) => {
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const invoices = hooks;
