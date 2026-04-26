import { useCallback, useMemo, useRef, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type {
  DentistEarning,
  DentistSortBy,
  RecentTransaction,
  TransactionSortBy,
  TreasuryQueryParams
} from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import {
  buildTreasurySummaryConvexArgs,
  mapConvexTreasurySummaryToResponse
} from '@/lib/convex/treasury-mappers';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useTreasuryTableUi } from '@/hooks/pages/_app/treasury/treasury-table-ui';

const DENTIST_SORT_MAPPING: ColumnSortMapping<DentistSortBy> = {
  dentistName: 'dentistName',
  commissionRate: 'commissionRate',
  procedureCount: 'visitCount',
  totalEarnings: 'totalEarnings'
};

const TRANSACTION_SORT_MAPPING: ColumnSortMapping<TransactionSortBy> = {
  invoiceNumber: 'invoiceNumber',
  totalAmount: 'totalAmount',
  clinicShare: 'clinicShare',
  dentistShare: 'dentistShare',
  receivedAt: 'receivedAt'
};

export type TreasuryTabFilter = 'top-doctors' | 'transactions';

const DEFAULT_TAB_FILTER: TreasuryTabFilter = 'top-doctors';
const TAB_FILTERS: TreasuryTabFilter[] = ['top-doctors', 'transactions'];

function toTreasuryTabFilter(value: string | undefined): TreasuryTabFilter {
  if (value && TAB_FILTERS.includes(value as TreasuryTabFilter)) {
    return value as TreasuryTabFilter;
  }

  return DEFAULT_TAB_FILTER;
}

export function useTreasuryPage() {
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/treasury' });
  const tabFilter = toTreasuryTabFilter(tab);

  const { dentistColumns, transactionColumns, tabs, labels } =
    useTreasuryTableUi();

  const [dentistSearch, setDentistSearch] = useState('');
  const [transactionSearch, setTransactionSearch] = useState('');
  const dentistSort = useTableSort(DENTIST_SORT_MAPPING);
  const transactionSort = useTableSort(TRANSACTION_SORT_MAPPING);

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/treasury',
        to: '/treasury',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const dentistFilterParam = tabFilter === 'top-doctors' ? filters : undefined;
  const transactionFilterParam =
    tabFilter === 'transactions' ? filters : undefined;

  const dentistTableFilters = useServerAdvancedFilters({
    fields: [],
    feature: 'treasury-dentists',
    initialFilterParam: dentistFilterParam,
    onFiltersChange:
      tabFilter === 'top-doctors' ? handleFiltersChange : undefined
  });
  const transactionTableFilters = useServerAdvancedFilters({
    fields: [],
    feature: 'treasury-transactions',
    initialFilterParam: transactionFilterParam,
    onFiltersChange:
      tabFilter === 'transactions' ? handleFiltersChange : undefined
  });

  const summaryQueryParams = useMemo(() => {
    const params: TreasuryQueryParams = {};
    const activeSearch =
      tabFilter === 'top-doctors' ? dentistSearch : transactionSearch;
    const activeFilter =
      tabFilter === 'top-doctors'
        ? dentistTableFilters.serializedFilter
        : transactionTableFilters.serializedFilter;
    if (activeSearch) {
      params.search = activeSearch;
    }
    if (activeFilter) {
      params.filter = activeFilter;
    }
    if (dentistSort.sortParams.sortBy) {
      params.dentistSortBy = dentistSort.sortParams.sortBy;
      params.dentistSortOrder = dentistSort.sortParams.sortOrder;
    }
    if (transactionSort.sortParams.sortBy) {
      params.transactionSortBy = transactionSort.sortParams.sortBy;
      params.transactionSortOrder = transactionSort.sortParams.sortOrder;
    }

    return Object.keys(params).length > 0 ? params : undefined;
  }, [
    tabFilter,
    dentistSearch,
    transactionSearch,
    dentistTableFilters.serializedFilter,
    transactionTableFilters.serializedFilter,
    dentistSort.sortParams,
    transactionSort.sortParams
  ]);
  const summaryArgs = useMemo(
    () => buildTreasurySummaryConvexArgs(summaryQueryParams),
    [summaryQueryParams]
  );
  const liveSummary = useQuery(convexApi.treasury.getSummary, summaryArgs);
  const summaryMapped = useMemo(
    () =>
      liveSummary === undefined
        ? undefined
        : mapConvexTreasurySummaryToResponse(liveSummary),
    [liveSummary]
  );
  const previousSummaryRef = useRef<ReturnType<
    typeof mapConvexTreasurySummaryToResponse
  > | null>(null);
  if (summaryMapped !== undefined) {
    previousSummaryRef.current = summaryMapped;
  }
  const summaryData = summaryMapped ?? previousSummaryRef.current ?? undefined;
  const summaryQuery = {
    data: summaryData,
    isLoading: liveSummary === undefined && previousSummaryRef.current === null,
    isFetching: liveSummary === undefined && previousSummaryRef.current !== null
  };

  const handleTabFilterChange = useCallback(
    (value: string) => {
      const nextTab = toTreasuryTabFilter(value);
      if (nextTab === tabFilter) {
        return;
      }

      navigate({
        to: '/treasury',
        search: (previousSearch) => ({
          ...previousSearch,
          tab: nextTab === DEFAULT_TAB_FILTER ? undefined : nextTab
        })
      });
    },
    [navigate, tabFilter]
  );

  const dentistsData = summaryQuery.data?.byDentist ?? [];
  const transactionsData = summaryQuery.data?.recentTransactions ?? [];

  const dentistDataTableProps = useMemo(
    (): DataTablePageProps<DentistEarning, unknown> => ({
      tableId: 'treasury-top-doctors',
      columns: dentistColumns,
      data: dentistsData,
      isLoading: summaryQuery.isLoading,
      isFetching: summaryQuery.isFetching,
      labels: labels.topDoctors,
      advancedFilters: dentistTableFilters.advancedFilters,
      onSearchChange: setDentistSearch,
      columnSortMapping: dentistSort.columnSortMapping,
      onSortingChange: dentistSort.onSortingChange
    }),
    [
      dentistColumns,
      dentistsData,
      summaryQuery.isLoading,
      summaryQuery.isFetching,
      labels.topDoctors,
      dentistTableFilters.advancedFilters,
      setDentistSearch,
      dentistSort
    ]
  );

  const transactionDataTableProps = useMemo(
    (): DataTablePageProps<RecentTransaction, unknown> => ({
      tableId: 'treasury-transactions',
      columns: transactionColumns,
      data: transactionsData,
      isLoading: summaryQuery.isLoading,
      isFetching: summaryQuery.isFetching,
      labels: labels.transactions,
      advancedFilters: transactionTableFilters.advancedFilters,
      onSearchChange: setTransactionSearch,
      columnSortMapping: transactionSort.columnSortMapping,
      onSortingChange: transactionSort.onSortingChange
    }),
    [
      transactionColumns,
      transactionsData,
      summaryQuery.isLoading,
      summaryQuery.isFetching,
      labels.transactions,
      transactionTableFilters.advancedFilters,
      setTransactionSearch,
      transactionSort
    ]
  );

  return {
    tabFilter,
    tabs,
    labels,
    handleTabFilterChange,
    dentistColumns,
    transactionColumns,
    dentistsData,
    transactionsData,
    dentistAdvancedFilters: dentistTableFilters.advancedFilters,
    onDentistSearchChange: setDentistSearch,
    transactionAdvancedFilters: transactionTableFilters.advancedFilters,
    onTransactionSearchChange: setTransactionSearch,
    dentistSort,
    transactionSort,
    isLoading: summaryQuery.isLoading,
    isFetching: summaryQuery.isFetching,
    dentistDataTableProps,
    transactionDataTableProps
  };
}
