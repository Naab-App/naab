import { useEffect, useMemo, useState } from 'react';

import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { treasurySummaryQueryOptions } from '@/api/treasury';
import type { DentistEarning, RecentTransaction } from '@/api/treasury/types';
import { BankIcon, ReceiptIcon, UsersIcon } from '@phosphor-icons/react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import { formatCurrency, formatDate } from '@/utils/common';

export type TreasuryTabFilter = 'top-doctors' | 'transactions';
const DEFAULT_TAB_FILTER: TreasuryTabFilter = 'top-doctors';

export function useTreasuryTables() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/treasury' });
  const tabFilter = (tab as TreasuryTabFilter) ?? DEFAULT_TAB_FILTER;

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/treasury',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const { data: summary } = useSuspenseQuery(treasurySummaryQueryOptions());

  const dentistColumns: ColumnDef<DentistEarning>[] = useMemo(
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

  const transactionColumns: ColumnDef<RecentTransaction>[] = useMemo(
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
          <span className="text-text-secondary text-sm">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      }
    ],
    [t, i18n.language]
  );

  const tabs: DataTableTabsConfig<DentistEarning | RecentTransaction> = {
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

  const labels = {
    topDoctors: {
      entriesLabel: t('treasury.tables.topDoctors.entriesLabel'),
      entriesIcon: UsersIcon,
      previousLabel: t('common.dataTable.previous'),
      nextLabel: t('common.dataTable.next'),
      emptyTitle: t('treasury.tables.topDoctors.empty'),
      emptyDescription: t('treasury.tables.topDoctors.emptyDescription'),
      emptyIcon: UsersIcon
    },
    transactions: {
      entriesLabel: t('treasury.tables.transactions.entriesLabel'),
      entriesIcon: ReceiptIcon,
      previousLabel: t('common.dataTable.previous'),
      nextLabel: t('common.dataTable.next'),
      emptyTitle: t('treasury.tables.transactions.empty'),
      emptyDescription: t('treasury.tables.transactions.emptyDescription'),
      emptyIcon: ReceiptIcon
    }
  };

  const handleTabFilterChange = (value: string) => {
    const nextTab = value as TreasuryTabFilter;
    if (nextTab === tabFilter) {
      return;
    }
    navigate({
      to: '/treasury',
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
    dentistsData: summary.byDentist,
    transactionsData: summary.recentTransactions
  };
}
