import { useMemo } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { DentistEarning, RecentTransaction } from '@/lib/convex/api';
import { ReceiptIcon, UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useDentistEarningsColumns } from '@/hooks/common/table-columns/dentist-earnings-columns';
import { useRecentTransactionsColumns } from '@/hooks/common/table-columns/recent-transactions-columns';

interface TreasuryTableLabels {
  entriesKey: string;
  entriesIcon: typeof UsersIcon;
  searchPlaceholder: string;
  previousLabel: string;
  nextLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyIcon: typeof UsersIcon;
}

export interface TreasuryTableLabelsMap {
  topDoctors: TreasuryTableLabels;
  transactions: TreasuryTableLabels;
}

export function useTreasuryTableUi() {
  const { t } = useTranslation();

  const dentistColumns = useDentistEarningsColumns({
    translationPrefix: 'treasury.tables.topDoctors'
  });

  const transactionColumns = useRecentTransactionsColumns({
    translationPrefix: 'treasury.tables.transactions'
  });

  const tabs = useMemo<DataTableTabsConfig<DentistEarning | RecentTransaction>>(
    () => ({
      field: '_tabType' as never,
      tabs: [
        {
          label: t('treasury.tables.tabs.topDoctors'),
          value: 'top-doctors'
        },
        {
          label: t('treasury.tables.tabs.transactions'),
          value: 'transactions'
        }
      ]
    }),
    [t]
  );

  const labels = useMemo<TreasuryTableLabelsMap>(() => {
    const previousLabel = t('common.dataTable.previous');
    const nextLabel = t('common.dataTable.next');

    return {
      topDoctors: {
        entriesKey: 'treasury.tables.topDoctors.entriesLabel',
        entriesIcon: UsersIcon,
        searchPlaceholder: t('common.dataTable.searchPlaceholders.dentists'),
        previousLabel,
        nextLabel,
        emptyTitle: t('treasury.tables.topDoctors.empty'),
        emptyDescription: t('treasury.tables.topDoctors.emptyDescription'),
        emptyIcon: UsersIcon
      },
      transactions: {
        entriesKey: 'treasury.tables.transactions.entriesLabel',
        entriesIcon: ReceiptIcon,
        searchPlaceholder: t(
          'common.dataTable.searchPlaceholders.transactions'
        ),
        previousLabel,
        nextLabel,
        emptyTitle: t('treasury.tables.transactions.empty'),
        emptyDescription: t('treasury.tables.transactions.emptyDescription'),
        emptyIcon: ReceiptIcon
      }
    };
  }, [t]);

  return {
    dentistColumns,
    transactionColumns,
    tabs,
    labels
  };
}
