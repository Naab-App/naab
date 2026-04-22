import { useCallback, useMemo, useState } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { api } from '@/lib/app-data';
import type {
  DentistEarning,
  DentistSortBy,
  RecentTransaction,
  TransactionSortBy,
  TreasuryQueryParams
} from '@/lib/domain-types/treasury';
import { ReceiptIcon, UsersIcon } from '@phosphor-icons/react';
import { keepPreviousData } from '@/lib/react-query-compat';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { useDentistEarningsColumns } from '@/hooks/common/table-columns/dentist-earnings-columns';
import { useRecentTransactionsColumns } from '@/hooks/common/table-columns/recent-transactions-columns';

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

interface TreasuryTableLabels {
  entriesKey: string;
  entriesIcon: typeof UsersIcon;
  searchPlaceholder: string;
  previousLabel: string;
  nextLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyIcon: typeof UsersIcon;
}

interface TreasuryTableLabelsMap {
  topDoctors: TreasuryTableLabels;
  transactions: TreasuryTableLabels;
}

function toTreasuryTabFilter(value: string | undefined): TreasuryTabFilter {
  if (value && TAB_FILTERS.includes(value as TreasuryTabFilter)) {
    return value as TreasuryTabFilter;
  }

  return DEFAULT_TAB_FILTER;
}

export function useTreasuryTables() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/treasury' });
  const tabFilter = toTreasuryTabFilter(tab);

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

  const dentistColumns = useDentistEarningsColumns({
    translationPrefix: 'treasury.tables.topDoctors'
  });

  const transactionColumns = useRecentTransactionsColumns({
    translationPrefix: 'treasury.tables.transactions'
  });

  const tabs = useMemo<DataTableTabsConfig<DentistEarning | RecentTransaction>>(
    () => ({
      field: '_tabType' as never,
      tabs: [
        {
          label: t('treasury.tables.tabs.topDoctors'),
          value: 'top-doctors'
        },
        {
          label: t('treasury.tables.tabs.transactions'),
          value: 'transactions'
        }
      ]
    }),
    [t]
  );

  const labels = useMemo<TreasuryTableLabelsMap>(() => {
    const previousLabel = t('common.dataTable.previous');
    const nextLabel = t('common.dataTable.next');

    return {
      topDoctors: {
        entriesKey: 'treasury.tables.topDoctors.entriesLabel',
        entriesIcon: UsersIcon,
        searchPlaceholder: t('common.dataTable.searchPlaceholders.dentists'),
        previousLabel,
        nextLabel,
        emptyTitle: t('treasury.tables.topDoctors.empty'),
        emptyDescription: t('treasury.tables.topDoctors.emptyDescription'),
        emptyIcon: UsersIcon
      },
      transactions: {
        entriesKey: 'treasury.tables.transactions.entriesLabel',
        entriesIcon: ReceiptIcon,
        searchPlaceholder: t(
          'common.dataTable.searchPlaceholders.transactions'
        ),
        previousLabel,
        nextLabel,
        emptyTitle: t('treasury.tables.transactions.empty'),
        emptyDescription: t('treasury.tables.transactions.emptyDescription'),
        emptyIcon: ReceiptIcon
      }
    };
  }, [t]);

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
