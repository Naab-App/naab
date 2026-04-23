import { useCallback, useMemo, useState } from 'react';
import type {
  DentistSortBy,
  ExpenseQueryParams,
  ExpenseSortBy,
  TransactionSortBy,
  TreasuryQueryParams
} from '@/lib/convex/api';
import { api } from '@/lib/convex/live-data';
import { keepPreviousData } from '@/lib/convex/live-state';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { useClinicTableUi } from '@/hooks/pages/_app/clinic/clinic-table-ui';
import {
  useClinicDentistFilterFields,
  useClinicExpenseFilterFields,
  useClinicTransactionFilterFields
} from '@/hooks/pages/_app/clinic/filter-fields';

const CLINIC_DENTIST_SORT_MAPPING: ColumnSortMapping<DentistSortBy> = {
  dentistName: 'dentistName',
  commissionRate: 'commissionRate',
  procedureCount: 'visitCount',
  totalEarnings: 'totalEarnings'
};

const CLINIC_TRANSACTION_SORT_MAPPING: ColumnSortMapping<TransactionSortBy> = {
  invoiceNumber: 'invoiceNumber',
  totalAmount: 'totalAmount',
  clinicShare: 'clinicShare',
  dentistShare: 'dentistShare',
  receivedAt: 'receivedAt'
};

const CLINIC_EXPENSE_SORT_MAPPING: ColumnSortMapping<ExpenseSortBy> = {
  category: 'category',
  totalAmount: 'totalAmount',
  createdAt: 'createdAt'
};

export type ClinicTabFilter = 'top-doctors' | 'transactions' | 'expenses';

const DEFAULT_TAB_FILTER: ClinicTabFilter = 'top-doctors';
const TAB_FILTERS: ClinicTabFilter[] = [
  'top-doctors',
  'transactions',
  'expenses'
];

function toClinicTabFilter(value: string | undefined): ClinicTabFilter {
  if (value && TAB_FILTERS.includes(value as ClinicTabFilter)) {
    return value as ClinicTabFilter;
  }

  return DEFAULT_TAB_FILTER;
}

export function useClinicPage() {
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/clinic' });
  const tabFilter = toClinicTabFilter(tab);

  const { dentistColumns, transactionColumns, expenseColumns, tabs, labels } =
    useClinicTableUi();

  const dentistSort = useServerSort(CLINIC_DENTIST_SORT_MAPPING);
  const transactionSort = useServerSort(CLINIC_TRANSACTION_SORT_MAPPING);
  const expenseSort = useServerSort(CLINIC_EXPENSE_SORT_MAPPING);

  const [dentistSearch, setDentistSearch] = useState('');
  const [transactionSearch, setTransactionSearch] = useState('');
  const [expenseSearch, setExpenseSearch] = useState('');

  const clinicDentistFilterFields = useClinicDentistFilterFields();
  const clinicTransactionFilterFields = useClinicTransactionFilterFields();
  const clinicExpenseFilterFields = useClinicExpenseFilterFields();

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/clinic',
        to: '/clinic',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const dentistFilterParam = tabFilter === 'top-doctors' ? filters : undefined;
  const transactionFilterParam =
    tabFilter === 'transactions' ? filters : undefined;
  const expenseFilterParam = tabFilter === 'expenses' ? filters : undefined;

  const dentistServerFilters = useServerAdvancedFilters({
    fields: clinicDentistFilterFields,
    feature: 'clinic-dentists',
    initialFilterParam: dentistFilterParam,
    onFiltersChange:
      tabFilter === 'top-doctors' ? handleFiltersChange : undefined
  });
  const transactionServerFilters = useServerAdvancedFilters({
    fields: clinicTransactionFilterFields,
    feature: 'clinic-transactions',
    initialFilterParam: transactionFilterParam,
    onFiltersChange:
      tabFilter === 'transactions' ? handleFiltersChange : undefined
  });
  const expenseServerFilters = useServerAdvancedFilters({
    fields: clinicExpenseFilterFields,
    feature: 'clinic-expenses',
    initialFilterParam: expenseFilterParam,
    onFiltersChange: tabFilter === 'expenses' ? handleFiltersChange : undefined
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

  const expenseQueryParams = useMemo(() => {
    const params: ExpenseQueryParams = { limit: 50 };
    if (expenseSearch) {
      params.search = expenseSearch;
    }
    if (expenseServerFilters.serializedFilter) {
      params.filter = expenseServerFilters.serializedFilter;
    }
    if (expenseSort.sortParams.sortBy) {
      params.sortBy = expenseSort.sortParams.sortBy;
      params.sortOrder = expenseSort.sortParams.sortOrder;
    }

    return params;
  }, [
    expenseSearch,
    expenseServerFilters.serializedFilter,
    expenseSort.sortParams
  ]);

  const summaryQuery = api.treasury.hooks.useGetTreasurySummary(
    summaryQueryParams,
    { placeholderData: keepPreviousData }
  );

  const expensesQuery = api.expenses.hooks.useGetExpenses(expenseQueryParams, {
    placeholderData: keepPreviousData
  });

  const handleTabFilterChange = useCallback(
    (value: string) => {
      const nextTab = toClinicTabFilter(value);
      if (nextTab === tabFilter) {
        return;
      }

      navigate({
        to: '/clinic',
        search: (previousSearch) => ({
          ...previousSearch,
          tab: nextTab === DEFAULT_TAB_FILTER ? undefined : nextTab,
          filters: undefined
        })
      });
    },
    [navigate, tabFilter]
  );

  const dentistsData = summaryQuery.data?.byDentist ?? [];
  const transactionsData = summaryQuery.data?.recentTransactions ?? [];
  const expensesData = expensesQuery.data?.data ?? [];

  return {
    tabFilter,
    tabs,
    labels,
    handleTabFilterChange,
    dentistColumns,
    transactionColumns,
    expenseColumns,
    dentistsData,
    transactionsData,
    expensesData,
    dentistSort,
    transactionSort,
    expenseSort,
    dentistAdvancedFilters: dentistServerFilters.advancedFilters,
    onDentistSearchChange: setDentistSearch,
    transactionAdvancedFilters: transactionServerFilters.advancedFilters,
    onTransactionSearchChange: setTransactionSearch,
    expenseAdvancedFilters: expenseServerFilters.advancedFilters,
    onExpenseSearchChange: setExpenseSearch,
    summaryIsLoading: summaryQuery.isLoading,
    summaryIsFetching: summaryQuery.isFetching,
    expensesIsLoading: expensesQuery.isLoading,
    expensesIsFetching: expensesQuery.isFetching
  };
}
