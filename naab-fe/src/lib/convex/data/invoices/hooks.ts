import { api as convexApi } from '@/lib/convex/api';
import {
  applyOptimisticInvoiceBillingPatient,
  applyOptimisticInvoiceCreate,
  applyOptimisticInvoiceDelete,
  applyOptimisticInvoicePayment,
  applyOptimisticInvoicePaymentAmount,
  applyOptimisticInvoicePaymentDeletion,
  getPaymentInvoiceFromCache,
  isOptimisticInvoiceId,
  type PaymentInvoiceCacheSource,
  type VisitInvoiceBillingSnapshot,
  removeInvoiceFromCache,
  replaceOptimisticInvoicePaymentIds,
  syncCrossEntityBillingFromVisits,
  syncInvoicePaymentSummaryToRelatedCaches,
  syncInvoiceToCache
} from '@/lib/convex/data/invoices/optimistics';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import type {
  AddInvoicePaymentRequest,
  AddInvoicePaymentResponse,
  AddInvoiceSplitPaymentRequest,
  AddInvoiceSplitPaymentResponse,
  CreateInvoiceRequest,
  CreateInvoiceResponse,
  DeleteInvoicePaymentResponse,
  DeleteInvoiceRequest,
  DeleteInvoiceResponse,
  GetInvoicesQueryParams,
  InvoicesQueryOptions,
  UpdateInvoiceBillingPatientRequest,
  UpdateInvoiceBillingPatientResponse,
  UpdateInvoicePaymentRequest,
  UpdateInvoicePaymentResponse,
} from '@/lib/convex/data/invoices/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { isPatientConvexQueryKey } from '@/lib/convex/data/patients/hooks';
import {
  applyInvoiceDeleteStatImpacts,
  captureInvoiceBillingBeforeState,
  collectBillingSyncTreasuryStatImpactsFromBefore,
  applyStatImpacts,
  invalidateStatQueriesInBackground,
  mergeStatOptimisticSnapshots,
  mergeStatSnapshotIntoRollback
} from '@/lib/convex/data/statistics/optimistics';
import { getVisitFromCache } from '@/lib/convex/data/visits/optimistics';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import {
  invalidateInvoiceConvexQueries,
  invalidateTreatmentPlanConvexQueries,
  invalidateVisitConvexQueries
} from '@/lib/convex/optimistics';
import { mapPaymentMethodFromApi } from '@naab/shared/billing';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

function parseAmount(value: number | string) {
  const parsed =
    typeof value === 'number' ? value : Number.parseFloat(String(value));

  if (!Number.isFinite(parsed)) {
    throw new Error('Invalid invoice amount');
  }

  return parsed;
}

function refreshInvoiceQueriesInBackground(queryClient: QueryClient) {
  void invalidateInvoiceConvexQueries(queryClient);
  refreshStatQueriesInBackground(queryClient);
}

function refreshVisitQueriesInBackground(queryClient: QueryClient) {
  void invalidateVisitConvexQueries(queryClient);
}

function refreshTreatmentPlanQueriesInBackground(queryClient: QueryClient) {
  void invalidateTreatmentPlanConvexQueries(queryClient);
}

function refreshPatientQueriesInBackground(queryClient: QueryClient) {
  void queryClient.invalidateQueries({
    predicate: (query) => isPatientConvexQueryKey(query.queryKey)
  });
}

function refreshStatQueriesInBackground(queryClient: QueryClient) {
  invalidateStatQueriesInBackground(queryClient);
}

function runBillingSyncWithTreasuryStats(
  queryClient: QueryClient,
  visits: VisitInvoiceBillingSnapshot[]
) {
  const before = captureInvoiceBillingBeforeState(queryClient, visits);
  const syncSnap = syncCrossEntityBillingFromVisits(queryClient, visits);
  const treasuryImpacts = collectBillingSyncTreasuryStatImpactsFromBefore(
    queryClient,
    before
  );
  const treasurySnap =
    treasuryImpacts.length > 0
      ? applyStatImpacts(queryClient, treasuryImpacts)
      : null;
  if (syncSnap && treasurySnap) {
    return mergeStatOptimisticSnapshots(syncSnap, treasurySnap);
  }

  return syncSnap ?? treasurySnap;
}

export const hooks = {
  useGetInvoice: (invoiceId: string, options?: InvoicesQueryOptions) => {
    const isEnabled =
      !!invoiceId &&
      !isOptimisticInvoiceId(invoiceId) &&
      (options?.enabled ?? true);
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
      ...invoiceQueries.list(params, options?.enabled),
      ...(options?.errorDisplay
        ? { meta: { errorDisplay: options.errorDisplay } }
        : {})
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
    const queryClient = useQueryClient();
    const createInvoice = useConvexMutation(convexApi.invoices.create);

    return useConvexMutationRequest({
      mutation: async (body: CreateInvoiceRequest) => {
        const optimisticCreate = applyOptimisticInvoiceCreate(
          queryClient,
          body
        );

        try {
          const data = await createInvoice(body);
          syncInvoiceToCache(queryClient, data.invoice);
          if (body.visitId) {
            const visit = getVisitFromCache(queryClient, body.visitId);
            if (visit) {
              runBillingSyncWithTreasuryStats(queryClient, [
                {
                  ...visit,
                  invoiceId: data.invoice.id,
                  invoiceStatus: data.invoice.status,
                  invoicePaidAmount:
                    parseAmount(data.invoice.paidAmount) ??
                    visit.invoicePaidAmount
                }
              ]);
            }
          }

          return data;
        } catch (error) {
          optimisticCreate.rollback();
          refreshInvoiceQueriesInBackground(queryClient);
          refreshVisitQueriesInBackground(queryClient);
          refreshTreatmentPlanQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncInvoiceToCache(queryClient, data.invoice);
        syncInvoicePaymentSummaryToRelatedCaches(queryClient, data.invoice);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteInvoice: (
    options?: MutationCallbacks<
      DeleteInvoiceResponse,
      DeleteInvoiceRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const deleteInvoice = useConvexMutation(convexApi.invoices.remove);

    return useConvexMutationRequest({
      mutation: async (body: DeleteInvoiceRequest) => {
        const deleteStatSnapshot = applyInvoiceDeleteStatImpacts(
          queryClient,
          body.invoiceId
        );
        const optimisticDelete = applyOptimisticInvoiceDelete(
          queryClient,
          body.invoiceId
        );
        const rollback = deleteStatSnapshot
          ? mergeStatSnapshotIntoRollback(
              optimisticDelete.rollback,
              deleteStatSnapshot
            )
          : optimisticDelete.rollback;

        try {
          return await deleteInvoice(body);
        } catch (error) {
          rollback();
          refreshInvoiceQueriesInBackground(queryClient);
          refreshVisitQueriesInBackground(queryClient);
          refreshTreatmentPlanQueriesInBackground(queryClient);
          refreshPatientQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        removeInvoiceFromCache(queryClient, data.invoiceId);
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateInvoiceBillingPatient: (
    options?: MutationCallbacks<
      UpdateInvoiceBillingPatientResponse,
      { invoiceId: string; body: UpdateInvoiceBillingPatientRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateBillingPatient = useConvexMutation(
      convexApi.invoices.updateBillingPatient
    );

    return useConvexMutationRequest({
      mutation: async ({ invoiceId, body }) => {
        const optimisticBillingPatient = applyOptimisticInvoiceBillingPatient(
          queryClient,
          invoiceId,
          body.billingPatientId
        );

        try {
          const data = await updateBillingPatient({
            invoiceId,
            billingPatientId: body.billingPatientId
          });
          syncInvoiceToCache(queryClient, data);

          return data;
        } catch (error) {
          optimisticBillingPatient.rollback();
          refreshInvoiceQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAddInvoicePayment: (
    options?: MutationCallbacks<
      AddInvoicePaymentResponse,
      { invoiceId: string; body: AddInvoicePaymentRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const createPayment = useConvexMutation(convexApi.payments.create);

    return useConvexMutationRequest({
      mutation: async ({ invoiceId, body }) => {
        if (!body.paidByPatientId) {
          throw new Error('No payment patient selected');
        }

        const amount = parseAmount(body.amount);
        const optimisticPayment = applyOptimisticInvoicePayment(
          queryClient,
          invoiceId,
          body
        );

        try {
          const data = await createPayment({
            invoiceId,
            paidByPatientId: body.paidByPatientId,
            amount,
            method: mapPaymentMethodFromApi(body.paymentMethod),
            notes: body.notes,
            paidAt: body.receivedAt
              ? new Date(body.receivedAt).getTime()
              : undefined
          });
          replaceOptimisticInvoicePaymentIds(queryClient, optimisticPayment, [
            data.paymentId
          ]);
          syncInvoiceToCache(queryClient, data.invoice);
          syncInvoicePaymentSummaryToRelatedCaches(queryClient, data.invoice);

          return data;
        } catch (error) {
          optimisticPayment.rollback();
          refreshInvoiceQueriesInBackground(queryClient);
          refreshVisitQueriesInBackground(queryClient);
          refreshTreatmentPlanQueriesInBackground(queryClient);
          refreshPatientQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useAddInvoiceSplitPayment: (
    options?: MutationCallbacks<
      AddInvoiceSplitPaymentResponse,
      { invoiceId: string; body: AddInvoiceSplitPaymentRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const createSplitPayment = useConvexMutation(
      convexApi.payments.createSplit
    );

    return useConvexMutationRequest({
      mutation: async ({ invoiceId, body }) => {
        if (!body.paidByPatientId) {
          throw new Error('No payment patient selected');
        }

        const entries = body.entries.map((entry) => ({
          amount: parseAmount(entry.amount),
          method: mapPaymentMethodFromApi(entry.paymentMethod),
          notes: entry.notes,
          paidAt: entry.receivedAt
            ? new Date(entry.receivedAt).getTime()
            : undefined
        }));
        const optimisticPayment = applyOptimisticInvoicePayment(
          queryClient,
          invoiceId,
          body
        );

        try {
          const data = await createSplitPayment({
            invoiceId,
            paidByPatientId: body.paidByPatientId,
            entries
          });
          replaceOptimisticInvoicePaymentIds(
            queryClient,
            optimisticPayment,
            data.paymentIds
          );
          syncInvoiceToCache(queryClient, data.invoice);
          syncInvoicePaymentSummaryToRelatedCaches(queryClient, data.invoice);

          return data;
        } catch (error) {
          optimisticPayment.rollback();
          refreshInvoiceQueriesInBackground(queryClient);
          refreshVisitQueriesInBackground(queryClient);
          refreshTreatmentPlanQueriesInBackground(queryClient);
          refreshPatientQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateInvoicePayment: (
    options?: MutationCallbacks<
      UpdateInvoicePaymentResponse,
      { paymentId: string; body: UpdateInvoicePaymentRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updatePayment = useConvexMutation(convexApi.payments.update);

    return useConvexMutationRequest({
      mutation: async ({ paymentId, body }) => {
        const amount = parseAmount(body.amount);
        const optimisticPaymentAmount = applyOptimisticInvoicePaymentAmount(
          queryClient,
          paymentId,
          amount
        );

        try {
          const data = await updatePayment({
            paymentId,
            amount
          });
          syncInvoiceToCache(queryClient, data.invoice);
          syncInvoicePaymentSummaryToRelatedCaches(queryClient, data.invoice);

          return data;
        } catch (error) {
          optimisticPaymentAmount.rollback();
          refreshInvoiceQueriesInBackground(queryClient);
          refreshVisitQueriesInBackground(queryClient);
          refreshTreatmentPlanQueriesInBackground(queryClient);
          refreshPatientQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteInvoicePayment: (
    options?: MutationCallbacks<DeleteInvoicePaymentResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deletePayment = useConvexMutation(convexApi.payments.remove);

    return useConvexMutationRequest({
      mutation: async (paymentId: string) => {
        const optimisticPaymentDeletion = applyOptimisticInvoicePaymentDeletion(
          queryClient,
          paymentId
        );

        try {
          const data = await deletePayment({ paymentId });
          syncInvoiceToCache(queryClient, data.invoice);
          syncInvoicePaymentSummaryToRelatedCaches(queryClient, data.invoice);

          return data;
        } catch (error) {
          optimisticPaymentDeletion.rollback();
          refreshInvoiceQueriesInBackground(queryClient);
          refreshVisitQueriesInBackground(queryClient);
          refreshTreatmentPlanQueriesInBackground(queryClient);
          refreshPatientQueriesInBackground(queryClient);

          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshPatientQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export { getPaymentInvoiceFromCache, type PaymentInvoiceCacheSource };
