import {
  ReceiptIcon,
  ShoppingCartIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { expensesQueryOptions } from '@/api/expenses';
import type { Expense } from '@/api/expenses/types';
import { treasurySummaryQueryOptions } from '@/api/treasury';
import type { DentistEarning, RecentTransaction, TreasuryQueryParams } from '@/api/treasury/types';
import { getSortingParams } from '@/hooks/common';
import { formatCurrency, formatDate } from '@/utils/common';

export type ClinicTabFilter = 'top-doctors' | 'transactions' | 'expenses';
const DEFAULT_TAB_FILTER: ClinicTabFilter = 'top-doctors';

const dentistSortFieldMap = {
  dentistName: 'dentistName',
  commissionRate: 'commissionRate',
  procedureCount: 'procedureCount',
  totalEarnings: 'totalEarnings'
} as const;

const transactionSortFieldMap = {
  invoiceNumber: 'invoiceNumber',
  totalAmount: 'totalAmount',
  clinicShare: 'clinicShare',
  dentistShare: 'dentistShare',
  receivedAt: 'receivedAt'
} as const;

type DentistSortField = 'dentistName' | 'totalEarnings' | 'procedureCount' | 'commissionRate';
type TransactionSortField = 'receivedAt' | 'totalAmount' | 'clinicShare' | 'dentistShare' | 'invoiceNumber';

export function useClinicTables() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/clinic' });
  const tabFilter = (tab as ClinicTabFilter) ?? DEFAULT_TAB_FILTER;
  const [dentistSorting, setDentistSorting] = useState<SortingState>([]);
  const [transactionSorting, setTransactionSorting] = useState<SortingState>([]);

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/clinic',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const dentistSortingParams = getSortingParams<DentistSortField>(dentistSorting, dentistSortFieldMap);
  const transactionSortingParams = getSortingParams<TransactionSortField>(transactionSorting, transactionSortFieldMap);

  const queryParams: TreasuryQueryParams | undefined = useMemo(() => {
    const hasDentistSort = !!dentistSortingParams.sortBy;
    const hasTransactionSort = !!transactionSortingParams.sortBy;

    if (!hasDentistSort && !hasTransactionSort) {
      return undefined;
    }

    const params: TreasuryQueryParams = {};
    if (hasDentistSort) {
      params.dentistSortBy = dentistSortingParams.sortBy;
      params.dentistSortOrder = dentistSortingParams.sortOrder;
    }
    if (hasTransactionSort) {
      params.transactionSortBy = transactionSortingParams.sortBy;
      params.transactionSortOrder = transactionSortingParams.sortOrder;
    }
    return params;
  }, [dentistSortingParams, transactionSortingParams]);

  const {
    data: summary,
    isLoading: isSummaryLoading,
    isFetching: isSummaryFetching
  } = useQuery({
    ...treasurySummaryQueryOptions(queryParams),
    placeholderData: keepPreviousData
  });

  const { data: expensesData, isLoading: isExpensesLoading } = useQuery({
    ...expensesQueryOptions({ limit: 50 }),
    placeholderData: keepPreviousData
  });

  const dentistColumns: ColumnDef<DentistEarning>[] = useMemo(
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
          <span className="text-text-secondary">{info.getValue<number>()}%</span>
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
        meta: { align: 'end' },
        cell: (info) => (
          <span className="font-medium text-success">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      }
    ],
    [t]
  );

  const transactionColumns: ColumnDef<RecentTransaction>[] = useMemo(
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
        meta: { align: 'end' },
        cell: (info) => (
          <span className="text-text-secondary text-sm">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      }
    ],
    [t, i18n.language]
  );

  const expenseColumns: ColumnDef<Expense>[] = useMemo(
    () => [
      {
        accessorKey: 'category',
        header: t('clinic.tables.expenses.columns.category'),
        size: 150,
        cell: (info) => {
          const expense = info.row.original;
          const categoryKey =
            expense.category === 'stock_purchase'
              ? 'clinic.tables.expenses.categoryStockPurchase'
              : 'clinic.tables.expenses.categoryOther';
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
            -{formatCurrency(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'notes',
        header: t('clinic.tables.expenses.columns.notes'),
        size: 200,
        cell: (info) => (
          <span className="text-text-secondary truncate">
            {info.getValue<string>() || '-'}
          </span>
        )
      },
      {
        accessorKey: 'createdAt',
        header: t('clinic.tables.expenses.columns.date'),
        size: 150,
        meta: { align: 'end' },
        cell: (info) => (
          <span className="text-text-secondary text-sm">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      }
    ],
    [t, i18n.language]
  );

  const tabs: DataTableTabsConfig<DentistEarning | RecentTransaction | Expense> = {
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
  };

  const labels = {
    topDoctors: {
      entriesKey: 'clinic.tables.topDoctors.entriesLabel',
      entriesIcon: UsersIcon,
      previousLabel: t('common.dataTable.previous'),
      nextLabel: t('common.dataTable.next'),
      emptyTitle: t('clinic.tables.topDoctors.empty'),
      emptyDescription: t('clinic.tables.topDoctors.emptyDescription'),
      emptyIcon: UsersIcon
    },
    transactions: {
      entriesKey: 'clinic.tables.transactions.entriesLabel',
      entriesIcon: ReceiptIcon,
      previousLabel: t('common.dataTable.previous'),
      nextLabel: t('common.dataTable.next'),
      emptyTitle: t('clinic.tables.transactions.empty'),
      emptyDescription: t('clinic.tables.transactions.emptyDescription'),
      emptyIcon: ReceiptIcon
    },
    expenses: {
      entriesKey: 'clinic.tables.expenses.entriesLabel',
      entriesIcon: ShoppingCartIcon,
      previousLabel: t('common.dataTable.previous'),
      nextLabel: t('common.dataTable.next'),
      emptyTitle: t('clinic.tables.expenses.empty'),
      emptyDescription: t('clinic.tables.expenses.emptyDescription'),
      emptyIcon: ShoppingCartIcon
    }
  };

  const handleTabFilterChange = (value: string) => {
    const nextTab = value as ClinicTabFilter;
    if (nextTab === tabFilter) {
      return;
    }
    navigate({
      to: '/clinic',
      search: (prev) => ({ ...prev, tab: nextTab })
    });
  };

  return {
    tabFilter,
    tabs,
    labels,
    handleTabFilterChange,
    dentistColumns,
    transactionColumns,
    expenseColumns,
    dentistsData: summary?.byDentist ?? [],
    transactionsData: summary?.recentTransactions ?? [],
    expensesData: expensesData?.data ?? [],
    dentistSorting,
    onDentistSortingChange: setDentistSorting,
    transactionSorting,
    onTransactionSortingChange: setTransactionSorting,
    isLoading: isSummaryLoading || isExpensesLoading,
    isFetching: isSummaryFetching
  };
}
