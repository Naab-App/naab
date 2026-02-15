import { useCallback, useEffect, useMemo } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { api } from '@/api';
import type { DentistEarning, RecentTransaction } from '@/api/treasury/types';
import { ReceiptIcon, UsersIcon } from '@phosphor-icons/react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { deriveFilterFields } from '@/components/common/data-table/advanced-filters/derive-filter-fields';
import { useAdvancedFilters } from '@/hooks/common/use-advanced-filters';
import { formatCurrency } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';

export type TreasuryTabFilter = 'top-doctors' | 'transactions';

const DEFAULT_TAB_FILTER: TreasuryTabFilter = 'top-doctors';
const TAB_FILTERS: TreasuryTabFilter[] = ['top-doctors', 'transactions'];

interface TreasuryTableLabels {
  entriesKey: string;
  entriesIcon: typeof UsersIcon;
  previousLabel: string;
  nextLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyIcon: typeof UsersIcon;
}

interface TreasuryTableLabelsMap {
  topDoctors: TreasuryTableLabels;
  transactions: TreasuryTableLabels;
}

function toTreasuryTabFilter(value: string | undefined): TreasuryTabFilter {
  if (value && TAB_FILTERS.includes(value as TreasuryTabFilter)) {
    return value as TreasuryTabFilter;
  }

  return DEFAULT_TAB_FILTER;
}

export function useTreasuryTables() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/treasury' });
  const tabFilter = toTreasuryTabFilter(tab);

  useEffect(() => {
    if (tab === tabFilter) {
      return;
    }

    navigate({
      to: '/treasury',
      search: (previousSearch) => ({ ...previousSearch, tab: tabFilter }),
      replace: true
    });
  }, [navigate, tab, tabFilter]);

  const summaryQuery = useSuspenseQuery(api.treasury.queryOptions.summary());

  const dentistColumns = useMemo<ColumnDef<DentistEarning>[]>(
    () => [
      {
        accessorKey: 'dentistName',
        header: t('treasury.tables.topDoctors.columns.name'),
        size: 200,
        cell: (info) => (
          <span className="font-medium text-text-primary">
            {info.getValue<string>()}
          </span>
        )
      },
      {
        accessorKey: 'commissionRate',
        header: t('treasury.tables.topDoctors.columns.rate'),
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
        header: t('treasury.tables.topDoctors.columns.procedures'),
        size: 120,
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-text-secondary">{info.getValue<number>()}</span>
        )
      },
      {
        accessorKey: 'totalEarnings',
        header: t('treasury.tables.topDoctors.columns.earnings'),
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

  const transactionColumns = useMemo<ColumnDef<RecentTransaction>[]>(
    () => [
      {
        accessorKey: 'invoiceNumber',
        header: t('treasury.tables.transactions.columns.invoice'),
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
        header: t('treasury.tables.transactions.columns.total'),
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
        header: t('treasury.tables.transactions.columns.clinic'),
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
        header: t('treasury.tables.transactions.columns.dentist'),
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
        header: t('treasury.tables.transactions.columns.date'),
        size: 150,
        meta: { align: 'end' },
        cell: (info) => (
          <span className="text-sm text-text-secondary">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      }
    ],
    [i18n.language, t]
  );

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
        previousLabel,
        nextLabel,
        emptyTitle: t('treasury.tables.topDoctors.empty'),
        emptyDescription: t('treasury.tables.topDoctors.emptyDescription'),
        emptyIcon: UsersIcon
      },
      transactions: {
        entriesKey: 'treasury.tables.transactions.entriesLabel',
        entriesIcon: ReceiptIcon,
        previousLabel,
        nextLabel,
        emptyTitle: t('treasury.tables.transactions.empty'),
        emptyDescription: t('treasury.tables.transactions.emptyDescription'),
        emptyIcon: ReceiptIcon
      }
    };
  }, [t]);

  const handleTabFilterChange = useCallback(
    (value: string) => {
      const nextTab = toTreasuryTabFilter(value);
      if (nextTab === tabFilter) {
        return;
      }

      navigate({
        to: '/treasury',
        search: (previousSearch) => ({ ...previousSearch, tab: nextTab })
      });
    },
    [navigate, tabFilter]
  );

  const dentistsData = summaryQuery.data.byDentist;
  const transactionsData = summaryQuery.data.recentTransactions;

  const dentistFilterFields = useMemo(
    () => deriveFilterFields(dentistColumns, dentistsData),
    [dentistColumns, dentistsData]
  );
  const transactionFilterFields = useMemo(
    () => deriveFilterFields(transactionColumns, transactionsData),
    [transactionColumns, transactionsData]
  );

  const dentistAdvancedFilters = useAdvancedFilters({ fields: dentistFilterFields });
  const transactionAdvancedFilters = useAdvancedFilters({ fields: transactionFilterFields });

  const filteredDentistsData = useMemo(() => {
    if (!dentistAdvancedFilters.isActive || dentistFilterFields.length === 0) {
      return dentistsData;
    }

    return dentistAdvancedFilters.filterData(dentistsData);
  }, [dentistAdvancedFilters.isActive, dentistAdvancedFilters.filterData, dentistsData, dentistFilterFields.length]);

  const filteredTransactionsData = useMemo(() => {
    if (!transactionAdvancedFilters.isActive || transactionFilterFields.length === 0) {
      return transactionsData;
    }

    return transactionAdvancedFilters.filterData(transactionsData);
  }, [transactionAdvancedFilters.isActive, transactionAdvancedFilters.filterData, transactionsData, transactionFilterFields.length]);

  return {
    tabFilter,
    tabs,
    labels,
    handleTabFilterChange,
    dentistColumns,
    transactionColumns,
    dentistsData: filteredDentistsData,
    transactionsData: filteredTransactionsData,
    dentistAdvancedFilters: dentistFilterFields.length > 0 ? dentistAdvancedFilters : undefined,
    transactionAdvancedFilters: transactionFilterFields.length > 0 ? transactionAdvancedFilters : undefined
  };
}
