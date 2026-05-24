import { useMemo } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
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
import { useTranslation } from 'react-i18next';
import { useClinicExpenseColumns } from '@/hooks/common/table-columns/clinic-expense-columns';
import { useDentistEarningsColumns } from '@/hooks/common/table-columns/dentist-earnings-columns';
import { useRecentTransactionsColumns } from '@/hooks/common/table-columns/recent-transactions-columns';

interface ClinicTableLabels {
  entriesKey: string;
  documentsKey: string;
  entriesIcon: typeof UsersIcon;
  searchPlaceholder: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyIcon: typeof UsersIcon;
}

interface ClinicTableLabelsMap {
  topDoctors: ClinicTableLabels;
  transactions: ClinicTableLabels;
  expenses: ClinicTableLabels;
}

export function useClinicTableUi() {
  const { t } = useTranslation();

  const dentistColumns = useDentistEarningsColumns({
    translationPrefix: 'clinic.tables.topDoctors',
    earningsAlign: 'start'
  });

  const transactionColumns = useRecentTransactionsColumns({
    translationPrefix: 'clinic.tables.transactions',
    dateAlign: 'start'
  });

  const expenseColumns = useClinicExpenseColumns({
    translationPrefix: 'clinic.tables.expenses'
  });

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
      topDoctors: {
        entriesKey: 'clinic.tables.topDoctors.entriesLabel',
        documentsKey: 'clinic.tables.topDoctors.documentsLabel',
        entriesIcon: UsersIcon,
        searchPlaceholder: t('common.dataTable.searchPlaceholders.dentists'),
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
        emptyTitle: t('clinic.tables.transactions.empty'),
        emptyDescription: t('clinic.tables.transactions.emptyDescription'),
        emptyIcon: ReceiptIcon
      },
      expenses: {
        entriesKey: 'clinic.tables.expenses.entriesLabel',
        documentsKey: 'clinic.tables.expenses.documentsLabel',
        entriesIcon: ShoppingCartIcon,
        searchPlaceholder: t('common.dataTable.searchPlaceholders.expenses'),
        emptyTitle: t('clinic.tables.expenses.empty'),
        emptyDescription: t('clinic.tables.expenses.emptyDescription'),
        emptyIcon: ShoppingCartIcon
      }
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
