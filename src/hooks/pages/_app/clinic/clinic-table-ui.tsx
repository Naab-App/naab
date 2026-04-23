import { useMemo } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type {
  DentistEarning,
  Expense,
  RecentTransaction
} from '@/lib/convex/api';
import {
  ReceiptIcon,
  ShoppingCartIcon,
  UsersIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { useDentistEarningsColumns } from '@/hooks/common/table-columns/dentist-earnings-columns';
import { useRecentTransactionsColumns } from '@/hooks/common/table-columns/recent-transactions-columns';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';

function getExpenseCategoryLabelKey(expense: Expense): string {
  if (expense.category === 'stock_purchase') {
    return 'clinic.tables.expenses.categoryStockPurchase';
  }

  return 'clinic.tables.expenses.categoryOther';
}

function formatNegativeCurrency(value: number): string {
  return formatCurrency(Math.abs(value));
}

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

export interface ClinicTableLabelsMap {
  topDoctors: ClinicTableLabels;
  transactions: ClinicTableLabels;
  expenses: ClinicTableLabels;
}

export function useClinicTableUi() {
  const { t, i18n } = useTranslation();

  const dentistColumns = useDentistEarningsColumns({
    translationPrefix: 'clinic.tables.topDoctors',
    earningsAlign: 'start'
  });

  const transactionColumns = useRecentTransactionsColumns({
    translationPrefix: 'clinic.tables.transactions',
    dateAlign: 'start'
  });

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
            {formatNegativeCurrency(parseNumeric(info.getValue<string>()))}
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

  return {
    dentistColumns,
    transactionColumns,
    expenseColumns,
    tabs,
    labels
  };
}
