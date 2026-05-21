import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { clinic } from '@/lib/convex/data/clinic';
import type {
  DentistEarning,
  DentistSortBy,
  Expense,
  ExpenseSortBy,
  GetClinicDentistInformationQueryParams,
  GetClinicFinancialExpensesQueryParams,
  GetClinicFinancialSummaryQueryParams,
  RecentTransaction,
  TransactionSortBy
} from '@/lib/convex/data/clinic';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  FINANCE_DENTIST_SORT_MAPPING,
  FINANCE_TRANSACTION_SORT_MAPPING,
  buildFinanceDataTableProps
} from '@/hooks/common/finance-summary-tables';
import { usePermissions } from '@/hooks/common/permissions';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import { useTableFilterFields } from '@/hooks/common/table-filter-fields';
import type {
  ColumnSortMapping,
  TableSortParams
} from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useClinicTableUi } from '@/hooks/pages/_app/clinic/clinic-table-ui';

const CLINIC_EXPENSE_SORT_MAPPING: ColumnSortMapping<ExpenseSortBy> = {
  category: 'category',
  totalAmount: { field: 'totalAmount', type: 'number' },
  createdAt: { field: 'createdAt', type: 'date' }
};

type ClinicTabFilter = 'top-doctors' | 'transactions' | 'expenses';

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

function getClinicTabSearchValue(tabFilter: ClinicTabFilter) {
  return tabFilter === DEFAULT_TAB_FILTER ? undefined : tabFilter;
}

function isFinancialTab(tabFilter: ClinicTabFilter): boolean {
  return tabFilter === 'transactions' || tabFilter === 'expenses';
}

function getFirstAllowedTabFilter(
  visibleTabFilters: readonly ClinicTabFilter[]
): ClinicTabFilter | null {
  return visibleTabFilters[0] ?? null;
}

function buildDentistInformationQueryParams(options: {
  dentistSearch: string;
  dentistFilter?: string;
  dentistSortParams: TableSortParams<DentistSortBy>;
}): GetClinicDentistInformationQueryParams | undefined {
  const params: GetClinicDentistInformationQueryParams = {};

  if (options.dentistSearch) {
    params.search = options.dentistSearch;
  }
  if (options.dentistFilter) {
    params.filter = options.dentistFilter;
  }
  if (options.dentistSortParams.sortBy) {
    params.dentistSortBy = options.dentistSortParams.sortBy;
    params.dentistSortOrder = options.dentistSortParams.sortOrder;
  }

  return Object.keys(params).length > 0 ? params : undefined;
}

function buildFinancialSummaryQueryParams(options: {
  transactionSearch: string;
  transactionFilter?: string;
  transactionSortParams: TableSortParams<TransactionSortBy>;
}): GetClinicFinancialSummaryQueryParams | undefined {
  const params: GetClinicFinancialSummaryQueryParams = {};

  if (options.transactionSearch) {
    params.search = options.transactionSearch;
  }
  if (options.transactionFilter) {
    params.filter = options.transactionFilter;
  }
  if (options.transactionSortParams.sortBy) {
    params.transactionSortBy = options.transactionSortParams.sortBy;
    params.transactionSortOrder = options.transactionSortParams.sortOrder;
  }

  return Object.keys(params).length > 0 ? params : undefined;
}

export function useClinicPage() {
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/clinic' });
  const requestedTabFilter = toClinicTabFilter(tab);
  const permissions = usePermissions();
  const canViewDentistInformation =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.CLINIC_DENTIST_INFORMATION);
  const canViewFinancials =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.CLINIC_FINANCIALS);

  const { dentistColumns, transactionColumns, expenseColumns, tabs, labels } =
    useClinicTableUi();
  const visibleTabFilters = useMemo(
    () =>
      TAB_FILTERS.filter((clinicTabFilter) => {
        if (clinicTabFilter === 'top-doctors') {
          return canViewDentistInformation;
        }

        return isFinancialTab(clinicTabFilter) && canViewFinancials;
      }),
    [canViewDentistInformation, canViewFinancials]
  );
  const firstAllowedTabFilter = getFirstAllowedTabFilter(visibleTabFilters);
  const tabFilter =
    firstAllowedTabFilter && visibleTabFilters.includes(requestedTabFilter)
      ? requestedTabFilter
      : (firstAllowedTabFilter ?? requestedTabFilter);
  const visibleTabs = useMemo(
    () => ({
      ...tabs,
      tabs: tabs.tabs.filter((clinicTab) =>
        visibleTabFilters.includes(clinicTab.value as ClinicTabFilter)
      )
    }),
    [tabs, visibleTabFilters]
  );

  const dentistSort = useTableSort<DentistSortBy>(FINANCE_DENTIST_SORT_MAPPING);
  const transactionSort = useTableSort<TransactionSortBy>(
    FINANCE_TRANSACTION_SORT_MAPPING
  );
  const expenseSort = useTableSort(CLINIC_EXPENSE_SORT_MAPPING);

  const [dentistSearch, setDentistSearch] = useState('');
  const [transactionSearch, setTransactionSearch] = useState('');
  const [expenseSearch, setExpenseSearch] = useState('');

  const { onFiltersChange: handleFiltersChange } = useUrlFilterSync({
    to: '/clinic'
  });

  useEffect(() => {
    if (!permissions.isPermissionsReady || !firstAllowedTabFilter) {
      return;
    }
    if (requestedTabFilter === tabFilter) {
      return;
    }

    void navigate({
      to: '/clinic',
      replace: true,
      search: (previousSearch) => ({
        ...previousSearch,
        tab: getClinicTabSearchValue(firstAllowedTabFilter),
        filters: undefined
      })
    });
  }, [
    firstAllowedTabFilter,
    navigate,
    permissions.isPermissionsReady,
    requestedTabFilter,
    tabFilter
  ]);

  const dentistFilterParam = tabFilter === 'top-doctors' ? filters : undefined;
  const transactionFilterParam =
    tabFilter === 'transactions' ? filters : undefined;
  const expenseFilterParam = tabFilter === 'expenses' ? filters : undefined;

  const dentistFilterFields = useTableFilterFields(dentistColumns, []);
  const transactionFilterFields = useTableFilterFields(transactionColumns, []);
  const expenseFilterFields = useTableFilterFields(expenseColumns, []);

  const dentistTableFilters = useServerAdvancedFilters({
    fields: dentistFilterFields,
    feature: 'clinic-dentists',
    initialFilterParam: dentistFilterParam,
    onFiltersChange:
      tabFilter === 'top-doctors' ? handleFiltersChange : undefined
  });
  const transactionTableFilters = useServerAdvancedFilters({
    fields: transactionFilterFields,
    feature: 'clinic-transactions',
    initialFilterParam: transactionFilterParam,
    onFiltersChange:
      tabFilter === 'transactions' ? handleFiltersChange : undefined
  });
  const expenseTableFilters = useServerAdvancedFilters({
    fields: expenseFilterFields,
    feature: 'clinic-expenses',
    initialFilterParam: expenseFilterParam,
    onFiltersChange: tabFilter === 'expenses' ? handleFiltersChange : undefined
  });

  const dentistInformationQueryParams = useMemo(
    () =>
      buildDentistInformationQueryParams({
        dentistSearch,
        dentistFilter: dentistTableFilters.serializedFilter,
        dentistSortParams: dentistSort.sortParams
      }),
    [
      dentistSearch,
      dentistTableFilters.serializedFilter,
      dentistSort.sortParams
    ]
  );

  const financialSummaryQueryParams = useMemo(
    () =>
      buildFinancialSummaryQueryParams({
        transactionSearch,
        transactionFilter: transactionTableFilters.serializedFilter,
        transactionSortParams: transactionSort.sortParams
      }),
    [
      transactionSearch,
      transactionTableFilters.serializedFilter,
      transactionSort.sortParams
    ]
  );

  const expenseQueryParams = useMemo(() => {
    const params: GetClinicFinancialExpensesQueryParams = { limit: 10 };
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
  const dentistInformationQuery = clinic.useGetDentistInformation(
    dentistInformationQueryParams,
    {
      enabled: canViewDentistInformation && tabFilter === 'top-doctors',
      errorDisplay: 'inline'
    }
  );
  const financialSummaryQuery = clinic.useGetFinancialSummary(
    financialSummaryQueryParams,
    {
      enabled: canViewFinancials && tabFilter === 'transactions',
      errorDisplay: 'inline'
    }
  );
  const expensesQuery = clinic.useGetFinancialExpenses(expenseQueryParams, {
    enabled: canViewFinancials && tabFilter === 'expenses',
    errorDisplay: 'inline'
  });
  const sourceDentistInformationQuery = clinic.useGetDentistInformation(
    undefined,
    {
      enabled: canViewDentistInformation,
      errorDisplay: 'silent'
    }
  );
  const sourceFinancialSummaryQuery = clinic.useGetFinancialSummary(undefined, {
    enabled: canViewFinancials,
    errorDisplay: 'silent'
  });
  const sourceExpensesQuery = clinic.useGetFinancialExpenses(
    { limit: 1 },
    {
      enabled: canViewFinancials,
      errorDisplay: 'silent'
    }
  );

  const handleTabFilterChange = useCallback(
    (value: string) => {
      const nextTab = toClinicTabFilter(value);
      if (nextTab === tabFilter || !visibleTabFilters.includes(nextTab)) {
        return;
      }

      navigate({
        to: '/clinic',
        search: (previousSearch) => ({
          ...previousSearch,
          tab: getClinicTabSearchValue(nextTab),
          filters: undefined
        })
      });
    },
    [navigate, tabFilter, visibleTabFilters]
  );

  const dentistsData = dentistInformationQuery.data?.byDentist ?? [];
  const transactionsData = financialSummaryQuery.data?.recentTransactions ?? [];
  const expensesData = expensesQuery.data?.data ?? [];
  const isDentistSourceEmpty =
    sourceDentistInformationQuery.data !== undefined &&
    sourceDentistInformationQuery.data.byDentist.length === 0;
  const isTransactionSourceEmpty =
    sourceFinancialSummaryQuery.data !== undefined &&
    sourceFinancialSummaryQuery.data.recentTransactions.length === 0;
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
        isError: dentistInformationQuery.isError,
        onRetry: dentistInformationQuery.refetch,
        isLoading: dentistInformationQuery.isLoading,
        isFetching: dentistInformationQuery.isFetching,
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
      dentistInformationQuery.isLoading,
      dentistInformationQuery.isFetching,
      dentistInformationQuery.isError,
      dentistInformationQuery.refetch,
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
        isError: financialSummaryQuery.isError,
        onRetry: financialSummaryQuery.refetch,
        isLoading: financialSummaryQuery.isLoading,
        isFetching: financialSummaryQuery.isFetching,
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
      financialSummaryQuery.isLoading,
      financialSummaryQuery.isFetching,
      financialSummaryQuery.isError,
      financialSummaryQuery.refetch,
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
      isError: expensesQuery.isError,
      onRetry: expensesQuery.refetch,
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
      expensesQuery.isError,
      expensesQuery.refetch,
      labels.expenses,
      expenseTableFilters.advancedFilters,
      setExpenseSearch,
      expenseSort
    ]
  );

  return {
    isPermissionsReady: permissions.isPermissionsReady,
    canViewDentistInformation,
    canViewFinancials,
    hasVisibleTabs: visibleTabs.tabs.length > 0,
    tabFilter,
    tabs: visibleTabs,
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
    dentistInformationIsLoading: dentistInformationQuery.isLoading,
    dentistInformationIsFetching: dentistInformationQuery.isFetching,
    financialSummaryIsLoading: financialSummaryQuery.isLoading,
    financialSummaryIsFetching: financialSummaryQuery.isFetching,
    expensesIsLoading: expensesQuery.isLoading,
    expensesIsFetching: expensesQuery.isFetching,
    dentistDataTableProps,
    transactionDataTableProps,
    expenseDataTableProps
  };
}
