import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PatientSortBy } from '@/lib/domain-types/patients';
import { api as convexApi } from '@/lib/convex/api';
import type { ConvexDashboardPatientRow } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery, useQueryClient } from '@/lib/react-query-compat';
import { useQuery as useConvexQuery } from 'convex/react';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import {
  functions,
  getCashFlowReferenceTimestampMs,
  mapConvexCashFlowToResponse,
  mapConvexKpiToDashboardStats,
  mapConvexPopularTreatmentsToResponse,
  mapConvexSalesStatsToResponse,
  mapConvexStockOverviewToResponse
} from './requests';
import type { CashFlowPeriod, DashboardQueryOptions } from './types';

const DASHBOARD_PATIENTS_PAGE_SIZE = 10;

type ConvexDashboardPatientSortBy =
  | 'fullName'
  | 'phone'
  | 'gender'
  | 'status'
  | 'createdAt';

function normalizeDashboardPatientsSort(
  sortBy: PatientSortBy | undefined,
  sortOrder: 'asc' | 'desc' | undefined
): {
  sortBy: ConvexDashboardPatientSortBy;
  sortOrder: 'asc' | 'desc';
} {
  const allowed: ConvexDashboardPatientSortBy[] = [
    'fullName',
    'phone',
    'gender',
    'status',
    'createdAt'
  ];
  const nextBy: ConvexDashboardPatientSortBy =
    sortBy !== undefined &&
    allowed.includes(sortBy as ConvexDashboardPatientSortBy)
      ? (sortBy as ConvexDashboardPatientSortBy)
      : 'createdAt';
  const nextOrder: 'asc' | 'desc' =
    sortOrder ?? (nextBy === 'createdAt' ? 'desc' : 'asc');

  return { sortBy: nextBy, sortOrder: nextOrder };
}

function resolveDashboardQueryEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetDashboardStats: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getDashboardStats>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveDashboardQueryEnabled(
      convexAuthedQuerySkip,
      enabled
    );
    const liveKpi = useConvexQuery(
      convexApi.dashboard.getKpiStats,
      isEnabled ? {} : 'skip'
    );

    useEffect(() => {
      if (!liveKpi) {
        return;
      }

      queryClient.setQueryData(
        keys.stats(),
        mapConvexKpiToDashboardStats(liveKpi)
      );
    }, [liveKpi, queryClient]);

    return useQuery({
      queryKey: keys.stats(),
      queryFn: () => functions.getDashboardStats(),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: isEnabled,
      ...queryOptions
    });
  },
  useGetPopularTreatments: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getPopularTreatments>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveDashboardQueryEnabled(
      convexAuthedQuerySkip,
      enabled
    );
    const livePopularTreatments = useConvexQuery(
      convexApi.dashboard.getPopularTreatments,
      isEnabled ? {} : 'skip'
    );

    useEffect(() => {
      if (!livePopularTreatments) {
        return;
      }

      queryClient.setQueryData(
        keys.popularTreatments(),
        mapConvexPopularTreatmentsToResponse(livePopularTreatments)
      );
    }, [livePopularTreatments, queryClient]);

    return useQuery({
      queryKey: keys.popularTreatments(),
      queryFn: () => functions.getPopularTreatments(),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      enabled: isEnabled,
      ...queryOptions
    });
  },
  useGetVisitorStats: (
    days: number = 90,
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getVisitorStats>>
    >
  ) => {
    return useQuery({
      queryKey: keys.visitorStats(days),
      queryFn: () => functions.getVisitorStats(days),
      ...options
    });
  },
  useGetCashFlow: (
    period: CashFlowPeriod = 'weekly',
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getCashFlow>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveDashboardQueryEnabled(
      convexAuthedQuerySkip,
      enabled
    );
    const [referenceTimestamp, setReferenceTimestamp] = useState(
      getCashFlowReferenceTimestampMs
    );

    useEffect(() => {
      const tick = () => {
        const next = getCashFlowReferenceTimestampMs();
        setReferenceTimestamp((previous) =>
          previous === next ? previous : next
        );
      };
      const id = window.setInterval(tick, 60_000);

      return () => window.clearInterval(id);
    }, []);

    const liveCashFlow = useConvexQuery(
      convexApi.dashboard.getCashFlow,
      isEnabled ? { period, referenceTimestamp } : 'skip'
    );

    useEffect(() => {
      if (!liveCashFlow) {
        return;
      }

      queryClient.setQueryData(
        keys.cashFlow(period),
        mapConvexCashFlowToResponse(liveCashFlow)
      );
    }, [liveCashFlow, period, queryClient]);

    return useQuery({
      queryKey: keys.cashFlow(period),
      queryFn: () => functions.getCashFlow(period, referenceTimestamp),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: isEnabled,
      ...queryOptions
    });
  },
  useGetSalesStats: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getSalesStats>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveDashboardQueryEnabled(
      convexAuthedQuerySkip,
      enabled
    );
    const [referenceTimestamp, setReferenceTimestamp] = useState(
      () => Date.now()
    );
    const timezoneOffsetMinutes = useMemo(
      () => new Date().getTimezoneOffset(),
      []
    );

    useEffect(() => {
      const id = window.setInterval(() => {
        setReferenceTimestamp(Date.now());
      }, 60_000);

      return () => window.clearInterval(id);
    }, []);

    const liveSalesStats = useConvexQuery(
      convexApi.dashboard.getSalesStats,
      isEnabled
        ? { referenceTimestamp, timezoneOffsetMinutes }
        : 'skip'
    );

    useEffect(() => {
      if (!liveSalesStats) {
        return;
      }

      queryClient.setQueryData(
        keys.salesStats(),
        mapConvexSalesStatsToResponse(liveSalesStats)
      );
    }, [liveSalesStats, queryClient]);

    return useQuery({
      queryKey: keys.salesStats(),
      queryFn: () =>
        functions.getSalesStats(referenceTimestamp, timezoneOffsetMinutes),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: isEnabled,
      ...queryOptions
    });
  },
  useGetStockOverview: (
    options?: DashboardQueryOptions<
      Awaited<ReturnType<typeof functions.getStockOverview>>
    >
  ) => {
    const queryClient = useQueryClient();
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled, ...queryOptions } = options ?? {};
    const isEnabled = resolveDashboardQueryEnabled(
      convexAuthedQuerySkip,
      enabled
    );
    const liveStockOverview = useConvexQuery(
      convexApi.dashboard.getStockOverviewForActiveClinic,
      isEnabled ? {} : 'skip'
    );

    useEffect(() => {
      if (!liveStockOverview) {
        return;
      }

      queryClient.setQueryData(
        keys.stockOverview(),
        mapConvexStockOverviewToResponse(liveStockOverview)
      );
    }, [liveStockOverview, queryClient]);

    return useQuery({
      queryKey: keys.stockOverview(),
      queryFn: () => functions.getStockOverview(),
      enabled: isEnabled,
      ...queryOptions
    });
  },

  /**
   * Dentist-scoped patient list for the dashboard table (Convex
   * `dashboard.listPatients`): only patients with at least one non-deleted
   * visit assigned to the signed-in dentist. Reactive while subscribed.
   */
  useDashboardListPatients: (
    filters: {
      search: string;
      isActive?: boolean;
      sortBy: PatientSortBy | undefined;
      sortOrder: 'asc' | 'desc' | undefined;
    },
    options?: Pick<DashboardQueryOptions<unknown>, 'enabled'>
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const { enabled } = options ?? {};
    const isEnabled = resolveDashboardQueryEnabled(
      convexAuthedQuerySkip,
      enabled
    );

    const [pageIndex, setPageIndex] = useState(0);
    const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);
    const filterKey = useMemo(
      () =>
        JSON.stringify({
          search: filters.search,
          isActive: filters.isActive,
          sortBy: filters.sortBy,
          sortOrder: filters.sortOrder
        }),
      [
        filters.search,
        filters.isActive,
        filters.sortBy,
        filters.sortOrder
      ]
    );
    const prevFilterKeyRef = useRef(filterKey);

    useEffect(() => {
      if (prevFilterKeyRef.current === filterKey) {
        return;
      }
      prevFilterKeyRef.current = filterKey;
      setPageIndex(0);
      setCursorStack([null]);
    }, [filterKey]);

    const [referenceTimestamp, setReferenceTimestamp] = useState(
      getCashFlowReferenceTimestampMs
    );

    useEffect(() => {
      const tick = () => {
        const next = getCashFlowReferenceTimestampMs();
        setReferenceTimestamp((previous) =>
          previous === next ? previous : next
        );
      };
      const id = window.setInterval(tick, 60_000);

      return () => window.clearInterval(id);
    }, []);

    const { sortBy: convexSortBy, sortOrder: convexSortOrder } =
      normalizeDashboardPatientsSort(filters.sortBy, filters.sortOrder);

    const paginationCursor = cursorStack[pageIndex] ?? null;

    const listArgs = isEnabled
      ? {
          search: filters.search.trim() || undefined,
          isActive: filters.isActive,
          sortBy: convexSortBy,
          sortOrder: convexSortOrder,
          referenceTimestamp,
          paginationOpts: {
            numItems: DASHBOARD_PATIENTS_PAGE_SIZE,
            cursor: paginationCursor
          }
        }
      : 'skip';

    const live = useConvexQuery(convexApi.dashboard.listPatients, listArgs);

    useEffect(() => {
      if (!live || live.isDone || !live.continueCursor) {
        return;
      }
      setCursorStack((stack) => {
        if (stack[pageIndex + 1] === live.continueCursor) {
          return stack;
        }
        const copy = [...stack];
        while (copy.length <= pageIndex + 1) {
          copy.push(null);
        }
        copy[pageIndex + 1] = live.continueCursor;

        return copy;
      });
    }, [live, pageIndex]);

    const rows: ConvexDashboardPatientRow[] = live?.page ?? [];
    const totalCount = live?.totalCount ?? 0;
    const isDone = live?.isDone ?? true;
    const isLoading =
      live === undefined && isEnabled && !convexAuthedQuerySkip;

    const goToNextPage = useCallback(() => {
      if (!live || live.isDone || !live.continueCursor) {
        return;
      }
      const nextCursor = live.continueCursor;
      setCursorStack((stack) => {
        const copy = [...stack];
        while (copy.length <= pageIndex + 1) {
          copy.push(null);
        }
        copy[pageIndex + 1] = nextCursor;

        return copy;
      });
      setPageIndex((i) => i + 1);
    }, [live, pageIndex]);

    const goToPreviousPage = useCallback(() => {
      setPageIndex((i) => Math.max(0, i - 1));
    }, []);

    const canGoNext = Boolean(live && !isDone);
    const canGoPrevious = pageIndex > 0;

    return {
      rows,
      totalCount,
      pageIndex,
      pageSize: DASHBOARD_PATIENTS_PAGE_SIZE,
      isLoading,
      goToNextPage,
      goToPreviousPage,
      canGoNext,
      canGoPrevious
    };
  }
};

export const dashboard = hooks;
