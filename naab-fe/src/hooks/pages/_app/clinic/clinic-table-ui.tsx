import { useMemo } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { DataTablePageLabels } from '@/@types/common/components/data-table/data-table-page';
import type {
  DentistEarning,
  Expense,
  RecentTransaction
} from '@/lib/convex/data/clinic';
import {
  ReceiptIcon,
  ShoppingCartIcon,
  UsersIcon
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { useSingleBranchMode } from '@/hooks/common/default-branch';
import { useDentistEarningsColumns } from '@/hooks/common/table-columns/dentist-earnings-columns';
import { useRecentTransactionsColumns } from '@/hooks/common/table-columns/recent-transactions-columns';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatDateTime } from '@/utils/common/date-format';

const EXPENSE_CATEGORY_LABEL_KEYS = {
  stock_purchase: 'clinic.tables.expenses.categoryStockPurchase',
  other: 'clinic.tables.expenses.categoryOther'
} as const satisfies Record<Expense['category'], string>;

const EXPENSE_CATEGORY_FILTER_VALUES = [
  'stock_purchase',
  'other'
] as const satisfies readonly Expense['category'][];

interface ClinicTableLabelsMap {
  topDoctors: DataTablePageLabels;
  transactions: DataTablePageLabels;
  expenses: DataTablePageLabels;
}

function buildClinicTableLabels(options: {
  prefix: string;
  icon: Icon;
  searchPlaceholder: string;
  t: (key: string) => string;
}): DataTablePageLabels {
  return {
    entriesKey: `${options.prefix}.entriesLabel`,
    documentsKey: `${options.prefix}.documentsLabel`,
    entriesIcon: options.icon,
    searchPlaceholder: options.t(options.searchPlaceholder),
    emptyTitle: options.t(`${options.prefix}.empty`),
    emptyDescription: options.t(`${options.prefix}.emptyDescription`),
    emptyIcon: options.icon
  };
}

export function useClinicTableUi() {
  const { t, i18n } = useTranslation();
  const { isSingleBranchMode } = useSingleBranchMode();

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
        meta: {
          filterType: 'enum',
          filterOptions: EXPENSE_CATEGORY_FILTER_VALUES.map((value) => ({
            label: t(EXPENSE_CATEGORY_LABEL_KEYS[value]),
            value
          }))
        },
        cell: (info) => {
          const expense = info.row.original;
          const branchLabel = expense.isAllBranches
            ? [expense.branchName, `(${t('stock.filters.allBranches')})`]
                .filter(Boolean)
                .join(' ')
            : expense.branchName;

          return (
            <div className="flex flex-col min-w-0">
              <TruncateText className="font-medium text-text-primary">
                {t(
                  expense.category === 'stock_purchase'
                    ? EXPENSE_CATEGORY_LABEL_KEYS.stock_purchase
                    : EXPENSE_CATEGORY_LABEL_KEYS.other
                )}
              </TruncateText>
              {!isSingleBranchMode && branchLabel && (
                <TruncateText className="text-xs text-text-secondary">
                  {branchLabel}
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
        meta: { align: 'center', filterType: 'number' },
        cell: (info) => (
          <span className="font-medium text-error">
            {formatCurrency(
              Math.abs(parseNumeric(info.getValue<string>()))
            )}
          </span>
        )
      },
      {
        accessorKey: 'createdAt',
        header: t('clinic.tables.expenses.columns.date'),
        size: 180,
        meta: { align: 'start', filterType: 'date' },
        cell: (info) => (
          <span className="text-sm text-text-secondary">
            {formatDateTime(i18n.language, info.getValue<string>())}
          </span>
        )
      },
      {
        accessorKey: 'notes',
        header: t('clinic.tables.expenses.columns.notes'),
        size: 200,
        meta: { filterType: 'string' },
        cell: (info) => (
          <TruncateText className="text-text-secondary">
            {info.getValue<string>() || '-'}
          </TruncateText>
        )
      }
    ],
    [i18n.language, isSingleBranchMode, t]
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

  const labels = useMemo<ClinicTableLabelsMap>(
    () => ({
      topDoctors: buildClinicTableLabels({
        prefix: 'clinic.tables.topDoctors',
        icon: UsersIcon,
        searchPlaceholder: 'common.dataTable.searchPlaceholders.dentists',
        t
      }),
      transactions: buildClinicTableLabels({
        prefix: 'clinic.tables.transactions',
        icon: ReceiptIcon,
        searchPlaceholder: 'common.dataTable.searchPlaceholders.transactions',
        t
      }),
      expenses: buildClinicTableLabels({
        prefix: 'clinic.tables.expenses',
        icon: ShoppingCartIcon,
        searchPlaceholder: 'common.dataTable.searchPlaceholders.expenses',
        t
      })
    }),
    [t]
  );

  return {
    dentistColumns,
    transactionColumns,
    expenseColumns,
    tabs,
    labels
  };
}
