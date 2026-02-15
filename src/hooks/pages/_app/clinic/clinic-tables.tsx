import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { api } from '@/api';
import type { Expense } from '@/api/expenses/types';
import type { DentistEarning, RecentTransaction } from '@/api/treasury/types';
import {
  ReceiptIcon,
  ShoppingCartIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { deriveFilterFields } from '@/components/common/data-table/advanced-filters/derive-filter-fields';
import { TruncateText } from '@/components/common/truncate-text';
import { useAdvancedFilters } from '@/hooks/common/use-advanced-filters';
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
  const { tab } = useSearch({ from: '/_app/clinic' });
  const tabFilter = toClinicTabFilter(tab);

  const [dentistSorting, setDentistSorting] = useState<SortingState>([]);
  const [transactionSorting, setTransactionSorting] = useState<SortingState>(
    []
  );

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

  const summaryQuery = useQuery({
    ...api.treasury.queryOptions.summary(),
    placeholderData: keepPreviousData
  });

  const expensesQuery = useQuery({
    ...api.expenses.queryOptions.list({ limit: 50 }),
    placeholderData: keepPreviousData
  });

  const dentistColumns = useMemo<ColumnDef<DentistEarning>[]>(
    () => [
      {
        accessorKey: 'dentistName',
        header: t('clinic.tables.topDoctors.columns.name'),
        size: 200,
        cell: (info) => (
          <span className="font-medium text-text-primary">
            {info.getValue<string>()}
          </span>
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
            <div className="flex flex-col">
              <span className="font-medium text-text-primary">
                {transaction.invoiceNumber}
              </span>
              <span className="text-xs text-text-secondary">
                {transaction.patientName}
              </span>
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
            <div className="flex flex-col">
              <span className="font-medium text-text-primary">
                {t(categoryKey)}
              </span>
              {expense.branchName && (
                <span className="text-xs text-text-secondary">
                  {expense.branchName}
                </span>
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
        search: (previousSearch) => ({ ...previousSearch, tab: nextTab })
      });
    },
    [navigate, tabFilter]
  );

  const dentistsData = summaryQuery.data?.byDentist ?? [];
  const transactionsData = summaryQuery.data?.recentTransactions ?? [];
  const expensesData = expensesQuery.data?.data ?? [];

  const dentistFilterFields = useMemo(
    () => deriveFilterFields(dentistColumns, dentistsData),
    [dentistColumns, dentistsData]
  );
  const transactionFilterFields = useMemo(
    () => deriveFilterFields(transactionColumns, transactionsData),
    [transactionColumns, transactionsData]
  );
  const expenseFilterFields = useMemo(
    () => deriveFilterFields(expenseColumns, expensesData),
    [expenseColumns, expensesData]
  );

  const dentistAdvancedFilters = useAdvancedFilters({ fields: dentistFilterFields });
  const transactionAdvancedFilters = useAdvancedFilters({ fields: transactionFilterFields });
  const expenseAdvancedFilters = useAdvancedFilters({ fields: expenseFilterFields });

  const filteredDentistsData = useMemo(() => {
    if (!dentistAdvancedFilters.isActive || dentistFilterFields.length === 0) return dentistsData;

    return dentistAdvancedFilters.filterData(dentistsData);
  }, [dentistAdvancedFilters.isActive, dentistAdvancedFilters.filterData, dentistsData, dentistFilterFields.length]);

  const filteredTransactionsData = useMemo(() => {
    if (!transactionAdvancedFilters.isActive || transactionFilterFields.length === 0) return transactionsData;

    return transactionAdvancedFilters.filterData(transactionsData);
  }, [transactionAdvancedFilters.isActive, transactionAdvancedFilters.filterData, transactionsData, transactionFilterFields.length]);

  const filteredExpensesData = useMemo(() => {
    if (!expenseAdvancedFilters.isActive || expenseFilterFields.length === 0) return expensesData;

    return expenseAdvancedFilters.filterData(expensesData);
  }, [expenseAdvancedFilters.isActive, expenseAdvancedFilters.filterData, expensesData, expenseFilterFields.length]);

  return {
    tabFilter,
    tabs,
    labels,
    handleTabFilterChange,
    dentistColumns,
    transactionColumns,
    expenseColumns,
    dentistsData: filteredDentistsData,
    transactionsData: filteredTransactionsData,
    expensesData: filteredExpensesData,
    dentistAdvancedFilters: dentistFilterFields.length > 0 ? dentistAdvancedFilters : undefined,
    transactionAdvancedFilters: transactionFilterFields.length > 0 ? transactionAdvancedFilters : undefined,
    expenseAdvancedFilters: expenseFilterFields.length > 0 ? expenseAdvancedFilters : undefined,
    dentistSorting,
    onDentistSortingChange: setDentistSorting,
    transactionSorting,
    onTransactionSortingChange: setTransactionSorting,
    isLoading: summaryQuery.isLoading || expensesQuery.isLoading,
    isFetching: summaryQuery.isFetching || expensesQuery.isFetching
  };
}
