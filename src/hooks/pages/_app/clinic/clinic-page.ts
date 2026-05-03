import { useCallback, useMemo, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { clinic } from '@/lib/convex/data/clinic';
import type {
  DentistEarning,
  DentistSortBy,
  Expense,
  ExpenseSortBy,
  GetClinicExpensesQueryParams,
  GetTreasurySummaryQueryParams,
  RecentTransaction,
  TransactionSortBy
} from '@/lib/convex/data/clinic';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import {
  getClinicDentistFilterFields,
  getClinicExpenseFilterFields,
  getClinicTransactionFilterFields
} from '@/constants/pages/_app/clinic/filter-fields';
import {
  FINANCE_DENTIST_SORT_MAPPING,
  FINANCE_TRANSACTION_SORT_MAPPING,
  buildFinanceDataTableProps,
  buildFinanceSummaryQueryParams
} from '@/hooks/common/finance-summary-tables';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useClinicTableUi } from '@/hooks/pages/_app/clinic/clinic-table-ui';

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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/clinic' });
  const tabFilter = toClinicTabFilter(tab);

  const { dentistColumns, transactionColumns, expenseColumns, tabs, labels } =
    useClinicTableUi();

  const dentistSort = useTableSort<DentistSortBy>(FINANCE_DENTIST_SORT_MAPPING);
  const transactionSort = useTableSort<TransactionSortBy>(
    FINANCE_TRANSACTION_SORT_MAPPING
  );
  const expenseSort = useTableSort(CLINIC_EXPENSE_SORT_MAPPING);

  const [dentistSearch, setDentistSearch] = useState('');
  const [transactionSearch, setTransactionSearch] = useState('');
  const [expenseSearch, setExpenseSearch] = useState('');

  const clinicDentistFilterFields = useMemo(
    () => getClinicDentistFilterFields(t),
    [t]
  );
  const clinicTransactionFilterFields = useMemo(
    () => getClinicTransactionFilterFields(t),
    [t]
  );
  const clinicExpenseFilterFields = useMemo(
    () => getClinicExpenseFilterFields(t),
    [t]
  );

  const { onFiltersChange: handleFiltersChange } = useUrlFilterSync({
    to: '/clinic'
  });

  const dentistFilterParam = tabFilter === 'top-doctors' ? filters : undefined;
  const transactionFilterParam =
    tabFilter === 'transactions' ? filters : undefined;
  const expenseFilterParam = tabFilter === 'expenses' ? filters : undefined;

  const dentistTableFilters = useServerAdvancedFilters({
    fields: clinicDentistFilterFields,
    feature: 'clinic-dentists',
    initialFilterParam: dentistFilterParam,
    onFiltersChange:
      tabFilter === 'top-doctors' ? handleFiltersChange : undefined
  });
  const transactionTableFilters = useServerAdvancedFilters({
    fields: clinicTransactionFilterFields,
    feature: 'clinic-transactions',
    initialFilterParam: transactionFilterParam,
    onFiltersChange:
      tabFilter === 'transactions' ? handleFiltersChange : undefined
  });
  const expenseTableFilters = useServerAdvancedFilters({
    fields: clinicExpenseFilterFields,
    feature: 'clinic-expenses',
    initialFilterParam: expenseFilterParam,
    onFiltersChange: tabFilter === 'expenses' ? handleFiltersChange : undefined
  });

  const summaryQueryParams = useMemo(() => {
    return buildFinanceSummaryQueryParams<
      DentistSortBy,
      TransactionSortBy,
      GetTreasurySummaryQueryParams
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

  const expenseQueryParams = useMemo(() => {
    const params: GetClinicExpensesQueryParams = { limit: 50 };
    if (expenseSearch) {
      params.search = expenseSearch;
    }
    if (expenseTableFilters.serializedFilter) {
      params.filter = expenseTableFilters.serializedFilter;
    }
    if (expenseSort.sortParams.sortBy) {
      params.sortBy = expenseSort.sortParams.sortBy;
      params.sortOrder = expenseSort.sortParams.sortOrder;
    }

    return params;
  }, [
    expenseSearch,
    expenseTableFilters.serializedFilter,
    expenseSort.sortParams
  ]);
  const summaryQuery = clinic.useGetTreasurySummary(summaryQueryParams);
  const expensesQuery = clinic.useGetClinicExpenses(expenseQueryParams);
  const sourceSummaryQuery = clinic.useGetTreasurySummary();
  const sourceExpensesQuery = clinic.useGetClinicExpenses({ limit: 1 });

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
  const isDentistSourceEmpty =
    sourceSummaryQuery.data !== undefined &&
    sourceSummaryQuery.data.byDentist.length === 0;
  const isTransactionSourceEmpty =
    sourceSummaryQuery.data !== undefined &&
    sourceSummaryQuery.data.recentTransactions.length === 0;
  const isExpenseSourceEmpty =
    sourceExpensesQuery.data !== undefined &&
    sourceExpensesQuery.data.meta.total === 0;

  const dentistDataTableProps = useMemo(
    (): DataTablePageProps<DentistEarning, unknown> =>
      buildFinanceDataTableProps({
        tableId: 'clinic-top-doctors',
        columns: dentistColumns,
        data: dentistsData,
        isSourceEmpty: isDentistSourceEmpty,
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
        tableId: 'clinic-transactions',
        columns: transactionColumns,
        data: transactionsData,
        isSourceEmpty: isTransactionSourceEmpty,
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
      summaryQuery.isLoading,
      summaryQuery.isFetching,
      labels.transactions,
      transactionTableFilters.advancedFilters,
      setTransactionSearch,
      transactionSort
    ]
  );

  const expenseDataTableProps = useMemo(
    (): DataTablePageProps<Expense, unknown> => ({
      tableId: 'clinic-expenses',
      columns: expenseColumns,
      data: expensesData,
      isSourceEmpty: isExpenseSourceEmpty,
      isLoading: expensesQuery.isLoading,
      isFetching: expensesQuery.isFetching,
      labels: labels.expenses,
      advancedFilters: expenseTableFilters.advancedFilters,
      onSearchChange: setExpenseSearch,
      columnSortMapping: expenseSort.columnSortMapping,
      onSortingChange: expenseSort.onSortingChange
    }),
    [
      expenseColumns,
      expensesData,
      isExpenseSourceEmpty,
      expensesQuery.isLoading,
      expensesQuery.isFetching,
      labels.expenses,
      expenseTableFilters.advancedFilters,
      setExpenseSearch,
      expenseSort
    ]
  );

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
    dentistAdvancedFilters: dentistTableFilters.advancedFilters,
    onDentistSearchChange: setDentistSearch,
    transactionAdvancedFilters: transactionTableFilters.advancedFilters,
    onTransactionSearchChange: setTransactionSearch,
    expenseAdvancedFilters: expenseTableFilters.advancedFilters,
    onExpenseSearchChange: setExpenseSearch,
    summaryIsLoading: summaryQuery.isLoading,
    summaryIsFetching: summaryQuery.isFetching,
    expensesIsLoading: expensesQuery.isLoading,
    expensesIsFetching: expensesQuery.isFetching,
    dentistDataTableProps,
    transactionDataTableProps,
    expenseDataTableProps
  };
}
