import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type {
  DentistEarning,
  RecentTransaction
} from '@/lib/convex/data/treasury';
import { ReceiptIcon, UsersIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';

export function buildTreasuryTableTabs(
  t: TFunction
): DataTableTabsConfig<DentistEarning | RecentTransaction> {
  return {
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
  };
}

export function buildTreasuryTableLabels(t: TFunction) {
  return {
    topDoctors: {
      entriesKey: 'treasury.tables.topDoctors.entriesLabel',
      entriesIcon: UsersIcon,
      searchPlaceholder: t('common.dataTable.searchPlaceholders.dentists'),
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
      emptyTitle: t('treasury.tables.transactions.empty'),
      emptyDescription: t('treasury.tables.transactions.emptyDescription'),
      emptyIcon: ReceiptIcon
    }
  };
}
