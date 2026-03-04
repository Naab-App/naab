import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { api } from '@/api';
import type { Expense, ExpenseQueryParams } from '@/api/expenses/types';
import type {
  DentistEarning,
  RecentTransaction,
  TreasuryQueryParams
} from '@/api/treasury/types';
import {
  ReceiptIcon,
  ShoppingCartIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import {
  useClinicDentistFilterFields,
  useClinicExpenseFilterFields,
  useClinicTransactionFilterFields
} from '@/hooks/pages/_app/clinic/filter-fields';
import { formatCurrency } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';

export type ClinicTabFilter = 'top-doctors' | 'transactions' | 'expenses';

const DEFAULT_TAB_FILTER: ClinicTabFilter = 'top-doctors';
const TAB_FILTERS: ClinicTabFilter[] = [
  'top-doctors',
  'transactions',
  'expenses'
];

interface ClinicTableLabels {
  entriesKey: string;
  documentsKey: string;
  entriesIcon: typeof UsersIcon;
  searchPlaceholder: string;
  previousLabel: string;
  nextLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyIcon: typeof UsersIcon;
}

interface ClinicTableLabelsMap {
  topDoctors: ClinicTableLabels;
  transactions: ClinicTableLabels;
  expenses: ClinicTableLabels;
}

function toClinicTabFilter(value: string | undefined): ClinicTabFilter {
  if (value && TAB_FILTERS.includes(value as ClinicTabFilter)) {
    return value as ClinicTabFilter;
  }

  return DEFAULT_TAB_FILTER;
}

function getExpenseCategoryLabelKey(expense: Expense): string {
  if (expense.category === 'stock_purchase') {
    return 'clinic.tables.expenses.categoryStockPurchase';
  }

  return 'clinic.tables.expenses.categoryOther';
}

function formatNegativeCurrency(value: number): string {
  return `-${formatCurrency(value)}`;
}

export function useClinicTables() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/clinic' });
  const tabFilter = toClinicTabFilter(tab);

  const [dentistSorting, setDentistSorting] = useState<SortingState>([]);
  const [transactionSorting, setTransactionSorting] = useState<SortingState>(
    []
  );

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

  useEffect(() => {
    if (tab === tabFilter) {
      return;
    }

    navigate({
      to: '/clinic',
      search: (previousSearch) => ({ ...previousSearch, tab: tabFilter }),
      replace: true
    });
  }, [navigate, tab, tabFilter]);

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

    return Object.keys(params).length > 0 ? params : undefined;
  }, [
    tabFilter,
    dentistSearch,
    transactionSearch,
    dentistServerFilters.serializedFilter,
    transactionServerFilters.serializedFilter
  ]);

  const expenseQueryParams = useMemo(() => {
    const params: ExpenseQueryParams = { limit: 50 };
    if (expenseSearch) {
      params.search = expenseSearch;
    }
    if (expenseServerFilters.serializedFilter) {
      params.filter = expenseServerFilters.serializedFilter;
    }

    return params;
  }, [expenseSearch, expenseServerFilters.serializedFilter]);

  const summaryQuery = useQuery({
    ...api.treasury.queryOptions.summary(summaryQueryParams),
    placeholderData: keepPreviousData
  });

  const expensesQuery = useQuery({
    ...api.expenses.queryOptions.list(expenseQueryParams),
    placeholderData: keepPreviousData
  });

  const dentistColumns = useMemo<ColumnDef<DentistEarning>[]>(
    () => [
      {
        accessorKey: 'dentistName',
        header: t('clinic.tables.topDoctors.columns.name'),
        size: 200,
        cell: (info) => (
          <TruncateText className="font-medium text-text-primary">
            {info.getValue<string>()}
          </TruncateText>
        )
      },
      {
        accessorKey: 'commissionRate',
        header: t('clinic.tables.topDoctors.columns.rate'),
        size: 100,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-text-secondary">
            {info.getValue<number>()}%
          </span>
        )
      },
      {
        accessorKey: 'procedureCount',
        header: t('clinic.tables.topDoctors.columns.procedures'),
        size: 120,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-text-secondary">{info.getValue<number>()}</span>
        )
      },
      {
        accessorKey: 'totalEarnings',
        header: t('clinic.tables.topDoctors.columns.earnings'),
        size: 150,
        meta: { align: 'start' },
        cell: (info) => (
          <span className="font-medium text-success">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      }
    ],
    [t]
  );

  const transactionColumns = useMemo<ColumnDef<RecentTransaction>[]>(
    () => [
      {
        accessorKey: 'invoiceNumber',
        header: t('clinic.tables.transactions.columns.invoice'),
        size: 150,
        cell: (info) => {
          const transaction = info.row.original;

          return (
            <div className="flex flex-col min-w-0">
              <TruncateText className="font-medium text-text-primary">
                {transaction.invoiceNumber}
              </TruncateText>
              <TruncateText className="text-xs text-text-secondary">
                {transaction.patientName}
              </TruncateText>
            </div>
          );
        }
      },
      {
        accessorKey: 'totalAmount',
        header: t('clinic.tables.transactions.columns.total'),
        size: 120,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="font-medium text-text-primary">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'clinicShare',
        header: t('clinic.tables.transactions.columns.clinic'),
        size: 120,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="font-medium text-success">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'dentistShare',
        header: t('clinic.tables.transactions.columns.dentist'),
        size: 120,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-text-secondary">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'receivedAt',
        header: t('clinic.tables.transactions.columns.date'),
        size: 150,
        meta: { align: 'start' },
        cell: (info) => (
          <span className="text-sm text-text-secondary">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      }
    ],
    [i18n.language, t]
  );

  const expenseColumns = useMemo<ColumnDef<Expense>[]>(
    () => [
      {
        accessorKey: 'category',
        header: t('clinic.tables.expenses.columns.category'),
        size: 150,
        cell: (info) => {
          const expense = info.row.original;
          const categoryKey = getExpenseCategoryLabelKey(expense);

          return (
            <div className="flex flex-col min-w-0">
              <TruncateText className="font-medium text-text-primary">
                {t(categoryKey)}
              </TruncateText>
              {expense.branchName && (
                <TruncateText className="text-xs text-text-secondary">
                  {expense.branchName}
                </TruncateText>
              )}
            </div>
          );
        }
      },
      {
        accessorKey: 'totalAmount',
        header: t('clinic.tables.expenses.columns.amount'),
        size: 150,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="font-medium text-error">
            {formatNegativeCurrency(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'notes',
        header: t('clinic.tables.expenses.columns.notes'),
        size: 200,
        cell: (info) => (
          <TruncateText className="text-text-secondary">
            {info.getValue<string>() || '-'}
          </TruncateText>
        )
      },
      {
        accessorKey: 'createdAt',
        header: t('clinic.tables.expenses.columns.date'),
        size: 150,
        meta: { align: 'start' },
        cell: (info) => (
          <span className="text-sm text-text-secondary">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      }
    ],
    [i18n.language, t]
  );

  const tabs = useMemo<
    DataTableTabsConfig<DentistEarning | RecentTransaction | Expense>
  >(
    () => ({
      field: '_tabType' as never,
      tabs: [
        {
          label: t('clinic.tables.tabs.topDoctors'),
          value: 'top-doctors'
        },
        {
          label: t('clinic.tables.tabs.transactions'),
          value: 'transactions'
        },
        {
          label: t('clinic.tables.tabs.expenses'),
          value: 'expenses'
        }
      ]
    }),
    [t]
  );

  const labels = useMemo<ClinicTableLabelsMap>(() => {
    const previousLabel = t('common.dataTable.previous');
    const nextLabel = t('common.dataTable.next');

    return {
      topDoctors: {
        entriesKey: 'clinic.tables.topDoctors.entriesLabel',
        documentsKey: 'clinic.tables.topDoctors.documentsLabel',
        entriesIcon: UsersIcon,
        searchPlaceholder: t('common.dataTable.searchPlaceholders.dentists'),
        previousLabel,
        nextLabel,
        emptyTitle: t('clinic.tables.topDoctors.empty'),
        emptyDescription: t('clinic.tables.topDoctors.emptyDescription'),
        emptyIcon: UsersIcon
      },
      transactions: {
        entriesKey: 'clinic.tables.transactions.entriesLabel',
        documentsKey: 'clinic.tables.transactions.documentsLabel',
        entriesIcon: ReceiptIcon,
        searchPlaceholder: t(
          'common.dataTable.searchPlaceholders.transactions'
        ),
        previousLabel,
        nextLabel,
        emptyTitle: t('clinic.tables.transactions.empty'),
        emptyDescription: t('clinic.tables.transactions.emptyDescription'),
        emptyIcon: ReceiptIcon
      },
      expenses: {
        entriesKey: 'clinic.tables.expenses.entriesLabel',
        documentsKey: 'clinic.tables.expenses.documentsLabel',
        entriesIcon: ShoppingCartIcon,
        searchPlaceholder: t('common.dataTable.searchPlaceholders.expenses'),
        previousLabel,
        nextLabel,
        emptyTitle: t('clinic.tables.expenses.empty'),
        emptyDescription: t('clinic.tables.expenses.emptyDescription'),
        emptyIcon: ShoppingCartIcon
      }
    };
  }, [t]);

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
          tab: nextTab,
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
    dentistSorting,
    onDentistSortingChange: setDentistSorting,
    transactionSorting,
    onTransactionSortingChange: setTransactionSorting,
    dentistAdvancedFilters: dentistServerFilters.advancedFilters,
    onDentistSearchChange: setDentistSearch,
    transactionAdvancedFilters: transactionServerFilters.advancedFilters,
    onTransactionSearchChange: setTransactionSearch,
    expenseAdvancedFilters: expenseServerFilters.advancedFilters,
    onExpenseSearchChange: setExpenseSearch,
    isLoading: summaryQuery.isLoading || expensesQuery.isLoading,
    isFetching: summaryQuery.isFetching || expensesQuery.isFetching
  };
}
