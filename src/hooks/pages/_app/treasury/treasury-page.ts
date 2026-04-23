import { useCallback, useMemo, useState } from 'react';
import type {
  DentistSortBy,
  TransactionSortBy,
  TreasuryQueryParams
} from '@/lib/convex/api';
import { api } from '@/lib/convex/live-data';
import { keepPreviousData } from '@/lib/convex/live-state';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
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
  const dentistSort = useServerSort(DENTIST_SORT_MAPPING);
  const transactionSort = useServerSort(TRANSACTION_SORT_MAPPING);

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

  const dentistServerFilters = useServerAdvancedFilters({
    fields: [],
    feature: 'treasury-dentists',
    initialFilterParam: dentistFilterParam,
    onFiltersChange:
      tabFilter === 'top-doctors' ? handleFiltersChange : undefined
  });
  const transactionServerFilters = useServerAdvancedFilters({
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
        ? dentistServerFilters.serializedFilter
        : transactionServerFilters.serializedFilter;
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
    dentistServerFilters.serializedFilter,
    transactionServerFilters.serializedFilter,
    dentistSort.sortParams,
    transactionSort.sortParams
  ]);

  const summaryQuery = api.treasury.hooks.useGetTreasurySummary(
    summaryQueryParams,
    { placeholderData: keepPreviousData }
  );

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

  return {
    tabFilter,
    tabs,
    labels,
    handleTabFilterChange,
    dentistColumns,
    transactionColumns,
    dentistsData,
    transactionsData,
    dentistAdvancedFilters: dentistServerFilters.advancedFilters,
    onDentistSearchChange: setDentistSearch,
    transactionAdvancedFilters: transactionServerFilters.advancedFilters,
    onTransactionSearchChange: setTransactionSearch,
    dentistSort,
    transactionSort,
    isLoading: summaryQuery.isLoading,
    isFetching: summaryQuery.isFetching
  };
}
