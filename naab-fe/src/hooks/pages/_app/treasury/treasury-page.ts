import { useCallback, useMemo, useRef, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type {
  DentistEarning,
  DentistSortBy,
  RecentTransaction,
  TransactionSortBy,
  TreasuryQueryParams
} from '@/lib/convex/data/treasury';
import {
  mapConvexTreasurySummaryToResponse,
  treasury as treasuryHooks
} from '@/lib/convex/data/treasury';
import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  FINANCE_DENTIST_SORT_MAPPING,
  FINANCE_TRANSACTION_SORT_MAPPING,
  buildFinanceDataTableProps,
  buildFinanceSummaryQueryParams
} from '@/hooks/common/finance-summary-tables';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import { useTableFilterFields } from '@/hooks/common/table-filter-fields';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useTreasuryTableUi } from '@/hooks/pages/_app/treasury/treasury-table-ui';

type TreasuryTabFilter = 'top-doctors' | 'transactions';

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
  const dentistSort = useTableSort<DentistSortBy>(FINANCE_DENTIST_SORT_MAPPING);
  const transactionSort = useTableSort<TransactionSortBy>(
    FINANCE_TRANSACTION_SORT_MAPPING
  );

  const { onFiltersChange: handleFiltersChange } = useUrlFilterSync({
    to: '/treasury'
  });

  const dentistFilterParam = tabFilter === 'top-doctors' ? filters : undefined;
  const transactionFilterParam =
    tabFilter === 'transactions' ? filters : undefined;

  const dentistFilterFields = useTableFilterFields(dentistColumns, []);
  const transactionFilterFields = useTableFilterFields(transactionColumns, []);

  const dentistTableFilters = useServerAdvancedFilters({
    fields: dentistFilterFields,
    feature: 'treasury-dentists',
    initialFilterParam: dentistFilterParam,
    onFiltersChange:
      tabFilter === 'top-doctors' ? handleFiltersChange : undefined
  });
  const transactionTableFilters = useServerAdvancedFilters({
    fields: transactionFilterFields,
    feature: 'treasury-transactions',
    initialFilterParam: transactionFilterParam,
    onFiltersChange:
      tabFilter === 'transactions' ? handleFiltersChange : undefined
  });

  const summaryQueryParams = useMemo(() => {
    return buildFinanceSummaryQueryParams<
      DentistSortBy,
      TransactionSortBy,
      TreasuryQueryParams
    >({
      isDentistTabActive: tabFilter === 'top-doctors',
      dentistSearch,
      transactionSearch,
      dentistFilter: dentistTableFilters.serializedFilter,
      transactionFilter: transactionTableFilters.serializedFilter,
      dentistSortParams: dentistSort.sortParams,
      transactionSortParams: transactionSort.sortParams
    });
  }, [
    tabFilter,
    dentistSearch,
    transactionSearch,
    dentistTableFilters.serializedFilter,
    transactionTableFilters.serializedFilter,
    dentistSort.sortParams,
    transactionSort.sortParams
  ]);
  const liveSummaryQuery = treasuryHooks.useGetTreasurySummary(
    summaryQueryParams,
    { errorDisplay: 'inline' }
  );
  const sourceSummaryQuery = treasuryHooks.useGetTreasurySummary(undefined, {
    errorDisplay: 'silent'
  });
  const liveSummary = liveSummaryQuery.data;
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
  const sourceSummary = useMemo(
    () =>
      sourceSummaryQuery.data === undefined
        ? undefined
        : mapConvexTreasurySummaryToResponse(sourceSummaryQuery.data),
    [sourceSummaryQuery.data]
  );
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
  const isDentistSourceEmpty =
    sourceSummary !== undefined && sourceSummary.byDentist.length === 0;
  const isTransactionSourceEmpty =
    sourceSummary !== undefined &&
    sourceSummary.recentTransactions.length === 0;

  const dentistDataTableProps = useMemo(
    (): DataTablePageProps<DentistEarning, unknown> =>
      buildFinanceDataTableProps({
        tableId: 'treasury-top-doctors',
        columns: dentistColumns,
        data: dentistsData,
        isSourceEmpty: isDentistSourceEmpty,
        isError: liveSummaryQuery.isError,
        onRetry: liveSummaryQuery.refetch,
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
      isDentistSourceEmpty,
      liveSummaryQuery.isError,
      liveSummaryQuery.refetch,
      summaryQuery.isLoading,
      summaryQuery.isFetching,
      labels.topDoctors,
      dentistTableFilters.advancedFilters,
      setDentistSearch,
      dentistSort
    ]
  );

  const transactionDataTableProps = useMemo(
    (): DataTablePageProps<RecentTransaction, unknown> =>
      buildFinanceDataTableProps({
        tableId: 'treasury-transactions',
        columns: transactionColumns,
        data: transactionsData,
        isSourceEmpty: isTransactionSourceEmpty,
        isError: liveSummaryQuery.isError,
        onRetry: liveSummaryQuery.refetch,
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
      isTransactionSourceEmpty,
      liveSummaryQuery.isError,
      liveSummaryQuery.refetch,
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
