import {
  type QueryClient,
  useMutation,
  useQueryClient
} from '@/lib/react-query-compat';
import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery as useConvexQuery } from 'convex/react';
import {
  calculateCommissionShare,
  resolveDentistCommissionRate,
  resolveViewerDentistContext
} from '../common/financial-context';
import type { MutationCallbacks } from '../common/types';
import {
  invalidateSalesRelatedStats,
  optimisticallyReduceRevenueAndOutstanding,
  optimisticallyReduceSalesStats,
  restoreDashboardStats,
  restoreSalesStats
} from '../dashboard/cache-utils';
import type {
  DashboardStatsResponse,
  SalesStatsResponse
} from '../dashboard/types';
import {
  type TreatmentPlanCascadeOptimisticSnapshot,
  applyOptimisticTreatmentPlanCascadeRemoval,
  restoreTreatmentPlanCascadeSnapshots
} from '../invoices/cache-utils';
import { invoicesKeys } from '../invoices/keys';
import {
  type TreasuryOptimisticContext,
  optimisticallyReduceTreasuryTotals,
  restoreTreasuryQueries,
  saveTreasuryQueries
} from '../treasury/cache-utils';
import { treasuryKeys } from '../treasury/keys';
import { visitsKeys } from '../visits/keys';
import type { VisitListResponse } from '../visits/types';
import {
  type CreateTreatmentPlanMutationVariables,
  type TreatmentPlanOptimisticContext,
  onErrorTreatmentPlan,
  onMutateCreateTreatmentPlan,
  onMutateUpdateTreatmentPlan,
  setCreatedTreatmentPlanFromResponse,
  setUpdatedTreatmentPlanFromResponse
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlanResponse,
  TreatmentPlansListResponse,
  TreatmentPlansQueryOptions,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';
import { parseNumeric } from '@/utils/common/currency';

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

export type DeleteTreatmentPlanOptimisticContext = {
  previousVisitLists: [readonly unknown[], VisitListResponse | undefined][];
  previousDashboardStats?: DashboardStatsResponse;
  previousSalesStats?: SalesStatsResponse;
  previousTreasury?: TreasuryOptimisticContext;
} & TreatmentPlanCascadeOptimisticSnapshot;

interface TreatmentPlanInvoiceSnapshot {
  paidAmount?: string | number | null;
  balance?: string | number | null;
  payments?: unknown[] | null;
}

function findTreatmentPlanSnapshot(
  queryClient: QueryClient,
  treatmentPlanId: string
):
  | TreatmentPlanResponse
  | TreatmentPlansListResponse['data'][number]
  | undefined {
  const detail = queryClient.getQueryData<TreatmentPlanResponse>(
    keys.detail(treatmentPlanId)
  );

  if (detail) {
    return detail;
  }

  const listQueries = queryClient.getQueriesData<TreatmentPlansListResponse>({
    queryKey: keys.lists()
  });

  for (const [, data] of listQueries) {
    const plan = data?.data.find((item) => item.id === treatmentPlanId);
    if (plan) {
      return plan;
    }
  }

  return undefined;
}

export const hooks = {
  useGetTreatmentPlans: (
    filters?: GetTreatmentPlansQueryParams,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlans>>
    >
  ) => {
    const activeClinic = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getTreatmentPlans>> | undefined
    >(undefined);
    const enabled = options?.enabled ?? true;
    const queryArgs = useMemo(() => {
      if (!enabled || activeClinic.shouldSkip || !activeClinic.activeClinicId) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinic.activeClinicId,
        patientId: filters?.patientId,
        search: filters?.search,
        page: filters?.page,
        limit: filters?.limit,
        sortBy: filters?.sortBy,
        sortOrder: filters?.sortOrder
      };
    }, [
      activeClinic.activeClinicId,
      activeClinic.shouldSkip,
      enabled,
      filters?.limit,
      filters?.page,
      filters?.patientId,
      filters?.search,
      filters?.sortBy,
      filters?.sortOrder
    ]);
    const query = useConvexQuery(
      convexApi.treatmentPlans.listDetailed,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getTreatmentPlans>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getTreatmentPlans>>)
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
        data: await functions.getTreatmentPlans(filters)
      })
    };
  },

  useGetTreatmentPlan: (
    treatmentPlanId: string,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof functions.getTreatmentPlan>>
    >
  ) => {
    const activeClinic = useActiveClinicId();
    const previousDataRef = useRef<
      Awaited<ReturnType<typeof functions.getTreatmentPlan>> | undefined
    >(undefined);
    const enabled = (options?.enabled ?? true) && !!treatmentPlanId;
    const queryArgs = useMemo(() => {
      if (
        !enabled ||
        activeClinic.shouldSkip ||
        !activeClinic.activeClinicId ||
        !treatmentPlanId
      ) {
        return 'skip' as const;
      }

      return {
        clinicId: activeClinic.activeClinicId,
        treatmentPlanId
      };
    }, [
      activeClinic.activeClinicId,
      activeClinic.shouldSkip,
      enabled,
      treatmentPlanId
    ]);
    const query = useConvexQuery(
      convexApi.treatmentPlans.getDetailed,
      queryArgs
    );

    if (query !== undefined) {
      previousDataRef.current =
        query as Awaited<ReturnType<typeof functions.getTreatmentPlan>>;
    }

    const shouldUsePlaceholder = options?.placeholderData !== undefined;
    const data =
      query !== undefined
        ? (query as Awaited<ReturnType<typeof functions.getTreatmentPlan>>)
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
        data: await functions.getTreatmentPlan(treatmentPlanId)
      })
    };
  },

  useCreateTreatmentPlan: (
    options?: MutationCallbacks<
      CreateTreatmentPlanResponse,
      CreateTreatmentPlanMutationVariables,
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateTreatmentPlanResponse,
      Error,
      CreateTreatmentPlanMutationVariables,
      TreatmentPlanOptimisticContext
    >({
      mutationKey: keys.create,
      mutationFn: ({ clientTempId: _clientTempId, ...body }) =>
        functions.createTreatmentPlan(body),
      onMutate: async (variables) => {
        const context = await onMutateCreateTreatmentPlan(
          queryClient,
          variables
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorTreatmentPlan(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setCreatedTreatmentPlanFromResponse(queryClient, data, context);
        queryClient.invalidateQueries({ queryKey: visitsKeys.all });
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdateTreatmentPlan: (
    options?: MutationCallbacks<
      UpdateTreatmentPlanResponse,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UpdateTreatmentPlanResponse,
      Error,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: keys.update,
      mutationFn: ({ treatmentPlanId, body }) =>
        functions.updateTreatmentPlan(treatmentPlanId, body),
      onMutate: async (variables) => {
        const context = await onMutateUpdateTreatmentPlan(
          queryClient,
          variables.treatmentPlanId,
          variables.body
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        onErrorTreatmentPlan(queryClient, variables.treatmentPlanId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        queryClient.invalidateQueries({
          queryKey: keys.detail(variables.treatmentPlanId)
        });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setUpdatedTreatmentPlanFromResponse(queryClient, data);
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteTreatmentPlan: (
    options?: MutationCallbacks<
      void,
      string,
      DeleteTreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      string,
      DeleteTreatmentPlanOptimisticContext
    >({
      mutationKey: keys.delete,
      mutationFn: async (treatmentPlanId) => {
        await functions.deleteTreatmentPlan(treatmentPlanId);
      },
      onMutate: async (treatmentPlanId) => {
        await queryClient.cancelQueries({
          queryKey: keys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: visitsKeys.lists(),
          exact: false
        });
        const deletedPlan = findTreatmentPlanSnapshot(
          queryClient,
          treatmentPlanId
        );
        const visitListQueries = queryClient.getQueriesData<VisitListResponse>({
          queryKey: visitsKeys.lists()
        });
        const previousVisitLists = visitListQueries.map(
          ([key, data]) =>
            [key, data] as [readonly unknown[], VisitListResponse | undefined]
        );
        const deletedPlanVisits = visitListQueries
          .flatMap(([, data]) => data?.data ?? [])
          .filter((visit) => visit.treatmentPlanId === treatmentPlanId);
        const deletedPlanInvoice = (
          deletedPlan as { invoice?: unknown } | undefined
        )?.invoice as TreatmentPlanInvoiceSnapshot | null | undefined;
        const totalPlanPrice = deletedPlanVisits.reduce(
          (sum, visit) => sum + parseNumeric(visit.totalPrice),
          0
        );
        const paidAmount =
          deletedPlanInvoice?.paidAmount != null
            ? parseNumeric(deletedPlanInvoice.paidAmount)
            : 0;
        const balance =
          deletedPlanInvoice?.balance != null
            ? parseNumeric(deletedPlanInvoice.balance)
            : Math.max(0, totalPlanPrice - paidAmount);
        const paymentsCount = Array.isArray(deletedPlanInvoice?.payments)
          ? deletedPlanInvoice.payments.length
          : paidAmount > 0
            ? 1
            : 0;
        const viewerDentist = resolveViewerDentistContext(queryClient);
        const uniqueDentistIds = Array.from(
          new Set(
            deletedPlanVisits
              .map((visit) => visit.dentistId)
              .filter((value): value is string => Boolean(value))
          )
        );
        const ownerDentistId =
          uniqueDentistIds.length === 1 ? uniqueDentistIds[0] : null;
        const revenueReduction =
          viewerDentist?.myDentistId &&
          ownerDentistId === viewerDentist.myDentistId
            ? calculateCommissionShare(paidAmount, viewerDentist.commissionRate)
            : 0;
        const commissionRate = ownerDentistId
          ? resolveDentistCommissionRate(
              queryClient,
              ownerDentistId,
              ownerDentistId === viewerDentist?.myDentistId
                ? viewerDentist.commissionRate
                : undefined
            )
          : null;
        let previousDashboardStats: DashboardStatsResponse | undefined;
        let previousSalesStats: SalesStatsResponse | undefined;
        let previousTreasury: TreasuryOptimisticContext | undefined;

        if (paidAmount > 0 || balance > 0) {
          previousDashboardStats =
            await optimisticallyReduceRevenueAndOutstanding(
              queryClient,
              revenueReduction,
              balance,
              paymentsCount,
              balance > 0 ? 1 : 0
            );
        }

        if (
          viewerDentist?.myDentistId &&
          ownerDentistId === viewerDentist.myDentistId &&
          (revenueReduction > 0 || balance > 0)
        ) {
          previousSalesStats = await optimisticallyReduceSalesStats(
            queryClient,
            revenueReduction,
            balance,
            paymentsCount
          );
        }

        if (paidAmount > 0 && commissionRate !== null) {
          previousTreasury = saveTreasuryQueries(queryClient);
          optimisticallyReduceTreasuryTotals(
            queryClient,
            paidAmount,
            commissionRate
          );
        }

        const cascade = await applyOptimisticTreatmentPlanCascadeRemoval(
          queryClient,
          treatmentPlanId,
          visitListQueries as [
            readonly unknown[],
            VisitListResponse | undefined
          ][]
        );
        await options?.onMutate?.(treatmentPlanId);

        return {
          previousVisitLists,
          previousDashboardStats,
          previousSalesStats,
          previousTreasury,
          ...cascade
        };
      },
      onError: (error, treatmentPlanId, context) => {
        if (context) {
          for (const [key, data] of context.previousVisitLists) {
            queryClient.setQueryData(key, data);
          }
          restoreTreatmentPlanCascadeSnapshots(queryClient, context);
          restoreDashboardStats(queryClient, context.previousDashboardStats);
          restoreSalesStats(queryClient, context.previousSalesStats);
          restoreTreasuryQueries(queryClient, context.previousTreasury);
        }
        options?.onError?.(error, treatmentPlanId, context);
      },
      onSettled: (data, error, treatmentPlanId, context) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() });
        queryClient.removeQueries({ queryKey: keys.detail(treatmentPlanId) });
        queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
        invalidateSalesRelatedStats(queryClient);
        queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
        options?.onSettled?.(data, error, treatmentPlanId, context);
      },
      onSuccess: (data, treatmentPlanId, context) => {
        options?.onSuccess?.(data, treatmentPlanId, context);
      }
    });
  }
};

export const treatmentPlans = hooks;
