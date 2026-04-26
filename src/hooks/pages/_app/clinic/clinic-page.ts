import { useCallback, useMemo, useRef, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type {
  DentistEarning,
  DentistSortBy,
  Expense,
  ExpenseListResponse,
  ExpenseQueryParams,
  ExpenseSortBy,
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
import { useTranslation } from 'react-i18next';
import {
  getClinicDentistFilterFields,
  getClinicExpenseFilterFields,
  getClinicTransactionFilterFields
} from '@/constants/pages/_app/clinic/filter-fields';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useClinicTableUi } from '@/hooks/pages/_app/clinic/clinic-table-ui';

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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/clinic' });
  const tabFilter = toClinicTabFilter(tab);

  const { dentistColumns, transactionColumns, expenseColumns, tabs, labels } =
    useClinicTableUi();

  const dentistSort = useTableSort(CLINIC_DENTIST_SORT_MAPPING);
  const transactionSort = useTableSort(CLINIC_TRANSACTION_SORT_MAPPING);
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

  const expenseQueryParams = useMemo(() => {
    const params: ExpenseQueryParams = { limit: 50 };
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

  const expenseArgs = useMemo(() => {
    return {
      page: expenseQueryParams.page,
      limit: expenseQueryParams.limit,
      category: expenseQueryParams.category,
      search: expenseQueryParams.search,
      filter: expenseQueryParams.filter,
      sortBy: expenseQueryParams.sortBy,
      sortOrder: expenseQueryParams.sortOrder
    };
  }, [expenseQueryParams]);

  const liveExpenses = useQuery(
    convexApi.expenses.listDetailedPage,
    expenseArgs
  );
  const previousExpensesRef = useRef<ExpenseListResponse | null>(null);
  const expensesMapped = useMemo(
    () =>
      liveExpenses === undefined
        ? undefined
        : (liveExpenses as ExpenseListResponse),
    [liveExpenses]
  );
  if (expensesMapped !== undefined) {
    previousExpensesRef.current = expensesMapped;
  }
  const expensesDataCombined =
    expensesMapped ?? previousExpensesRef.current ?? undefined;
  const expensesQuery = {
    data: expensesDataCombined,
    isLoading:
      liveExpenses === undefined && previousExpensesRef.current === null,
    isFetching:
      liveExpenses === undefined && previousExpensesRef.current !== null
  };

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

  const dentistDataTableProps = useMemo(
    (): DataTablePageProps<DentistEarning, unknown> => ({
      tableId: 'clinic-top-doctors',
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
      tableId: 'clinic-transactions',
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

  const expenseDataTableProps = useMemo(
    (): DataTablePageProps<Expense, unknown> => ({
      tableId: 'clinic-expenses',
      columns: expenseColumns,
      data: expensesData,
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
