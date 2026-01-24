import { useEffect, useMemo, useState } from 'react';

import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { DataTableFiltersConfig } from '@/@types/common/data-table-filters';
import { api } from '@/api';
import type {
  InvoiceListItem,
  InvoicePayment,
  InvoiceStatus
} from '@/api/invoices/types';
import {
  CaretDownIcon,
  CaretRightIcon,
  CheckCircleIcon,
  ClockIcon,
  DownloadSimpleIcon,
  PencilSimpleIcon,
  PercentIcon,
  ProhibitIcon,
  ReceiptIcon,
  StarIcon,
  TrashIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import { UserAvatar } from '@/components/ui/avatar';
import { usePermissions } from '@/hooks/common';
import { Badge } from '@/components/ui/badge';
import { cn, formatCurrency, formatDate } from '@/utils/common';
import { downloadInvoice } from '@/utils/pages/sales';

export type { InvoiceStatus, InvoicePayment };

export type InvoiceTabFilter =
  | 'all'
  | 'draft'
  | 'pending'
  | 'partial'
  | 'paid'
  | 'overdue'
  | 'cancelled';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning';

// Payment types for PaymentHistoryRow
export type PaymentMethodType = string;
export type PaymentRecord = {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethodType;
  receiptNumber: string;
};

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';
  return `${patient.firstName} ${patient.lastName}`;
}

function isNewInvoice(createdAt: string): boolean {
  const createdDate = new Date(createdAt);
  const now = new Date();
  const diffInHours =
    (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60);
  return diffInHours < 24;
}

const DEFAULT_TAB_FILTER: InvoiceTabFilter = 'all';

export type SalesTableHook = ReturnType<typeof useSalesTable>;

interface UseSalesTableOptions {
  onDeleteInvoice?: (invoice: InvoiceListItem) => void;
}

export function useSalesTable(options?: UseSalesTableOptions) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/sales' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const { role, dentistId } = usePermissions();
  const isDentistRole = role === 'dentist';

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/sales',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const statusFilter = tabFilter === 'all' ? undefined : tabFilter;
  const queryParams = useMemo(() => {
    const params: Record<string, string | undefined> = {
      include: 'payments,appointments'
    };
    if (statusFilter) {
      params.status = statusFilter;
    }
    if (isDentistRole && dentistId) {
      params.dentistId = dentistId;
    }
    return params;
  }, [statusFilter, isDentistRole, dentistId]);
  const invoicesQuery = api.invoices.useGetInvoices(queryParams);

  const toggleRowExpansion = (rowId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }
      return next;
    });
  };

  const isRowExpanded = (rowId: string) => expandedRows.has(rowId);

  const canExpand = (invoice: InvoiceListItem) =>
    invoice.status === 'paid' || invoice.status === 'partial';

  const handleDownload = (invoice: InvoiceListItem) => {
    downloadInvoice(invoice);
  };

  const columns: ColumnDef<InvoiceListItem>[] = [
    {
      accessorKey: 'invoiceNumber',
      header: t('sales.table.columns.invoiceNumber' as never),
      size: 320,
      cell: (info) => {
        const invoice = info.row.original;
        const isNew = isNewInvoice(invoice.createdAt);
        return (
          <div className="flex items-center gap-2">
            <span className="text-text-primary font-medium">
              {invoice.invoiceNumber}
            </span>
            {isNew && (
              <Badge variant="secondary" icon={<StarIcon weight="fill" />}>
                {t('sales.table.newBadge' as never)}
              </Badge>
            )}
          </div>
        );
      }
    },
    {
      accessorKey: 'patient',
      header: t('sales.table.columns.patientName' as never),
      size: 320,
      cell: (info) => {
        const invoice = info.row.original;
        const patientName = getPatientFullName(invoice.patient);
        return (
          <div className="flex items-center gap-3">
            <UserAvatar name={patientName} size="md" />
            <span className="font-medium text-secondary-foreground">
              {patientName}
            </span>
          </div>
        );
      }
    },
    {
      accessorKey: 'title',
      header: t('sales.table.columns.title' as never),
      meta: { hideOnMobile: true },
      cell: (info) => (
        <span className="text-text-secondary">{info.getValue<string>()}</span>
      )
    },
    {
      accessorKey: 'createdAt',
      header: t('sales.table.columns.createdAt' as never),
      meta: { hideOnMobile: true },
      cell: (info) => (
        <span className="text-text-primary">
          {formatDate(i18n.language, info.getValue<string>())}
        </span>
      )
    },
    {
      accessorKey: 'totalAmount',
      header: t('sales.table.columns.totalAmount' as never),
      cell: (info) => (
        <span className="text-text-primary font-medium">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'balance',
      header: t('sales.table.columns.balance' as never),
      meta: { hideOnMobile: true },
      cell: (info) => {
        const balance = info.getValue<number>();
        const colorClass = balance > 0 ? 'text-red-500' : 'text-green-600';
        return (
          <span className={`font-medium ${colorClass}`}>
            {formatCurrency(balance)}
          </span>
        );
      }
    },
    {
      accessorKey: 'status',
      header: t('sales.table.columns.status' as never),
      cell: (info) => {
        const status = info.getValue<InvoiceStatus>();
        const statusMeta: Record<
          InvoiceStatus,
          { variant: BadgeVariant; icon: JSX.Element }
        > = {
          draft: {
            variant: 'outline',
            icon: <PencilSimpleIcon weight="bold" />
          },
          pending: { variant: 'warning', icon: <ClockIcon weight="bold" /> },
          partial: { variant: 'default', icon: <PercentIcon weight="bold" /> },
          paid: { variant: 'success', icon: <CheckCircleIcon weight="bold" /> },
          overdue: {
            variant: 'destructive',
            icon: <WarningCircleIcon weight="bold" />
          },
          cancelled: {
            variant: 'secondary',
            icon: <ProhibitIcon weight="bold" />
          }
        };
        const meta = statusMeta[status];
        return (
          <Badge variant={meta.variant} icon={meta.icon}>
            {t(`sales.table.status.${status}` as never)}
          </Badge>
        );
      }
    },
    {
      id: 'actions',
      header: '',
      cell: (info) => {
        const invoice = info.row.original;
        const canExpandRow = canExpand(invoice);
        const expanded = isRowExpanded(invoice.id);
        return (
          <div className="flex items-center justify-end gap-1">
            {options?.onDeleteInvoice &&
              invoice.status !== 'cancelled' &&
              invoice.status !== 'paid' &&
              invoice.paidAmount === 0 &&
              !isDentistRole && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  options.onDeleteInvoice?.(invoice);
                }}
                className="p-2 rounded-lg hover:bg-destructive/10 transition-colors text-text-secondary hover:text-destructive cursor-pointer"
                title={t('sales.table.actions.delete' as never)}
              >
                <TrashIcon className="size-5" weight="bold" />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDownload(invoice);
              }}
              className="p-2 rounded-lg hover:bg-secondary/50 transition-colors text-text-secondary hover:text-secondary-foreground cursor-pointer"
              title={t('sales.table.actions.download' as never)}
            >
              <DownloadSimpleIcon className="size-5" weight="bold" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (canExpandRow) {
                  toggleRowExpansion(invoice.id);
                }
              }}
              disabled={!canExpandRow}
              className={cn(
                'p-2 rounded-lg transition-colors',
                canExpandRow
                  ? 'hover:bg-secondary/50 text-text-secondary hover:text-secondary-foreground cursor-pointer'
                  : 'text-text-tertiary/50 cursor-not-allowed'
              )}
              title={t('sales.table.actions.togglePayments' as never)}
            >
              {expanded ? (
                <CaretDownIcon className="size-5" weight="bold" />
              ) : (
                <CaretRightIcon
                  className="size-5 rtl:rotate-180"
                  weight="bold"
                />
              )}
            </button>
          </div>
        );
      }
    }
  ];

  const tabs: DataTableTabsConfig<InvoiceListItem> = {
    field: 'status',
    tabs: [
      { label: t('sales.table.tabs.draft' as never), value: 'draft' },
      { label: t('sales.table.tabs.pending' as never), value: 'pending' },
      { label: t('sales.table.tabs.partial' as never), value: 'partial' },
      { label: t('sales.table.tabs.paid' as never), value: 'paid' },
      { label: t('sales.table.tabs.overdue' as never), value: 'overdue' },
      { label: t('sales.table.tabs.cancelled' as never), value: 'cancelled' }
    ]
  };

  const labels = {
    allTabLabel: t('sales.table.tabs.all' as never),
    entriesLabel: t('sales.table.labels.entries' as never),
    entriesIcon: ReceiptIcon,
    previousLabel: t('sales.table.labels.previous' as never),
    nextLabel: t('sales.table.labels.next' as never),
    emptyTitle: t('sales.table.labels.emptyMessage' as never),
    emptyDescription: t('sales.table.labels.emptyDescription' as never),
    emptyIcon: ReceiptIcon
  };
  const filtersConfig: DataTableFiltersConfig = useMemo(
    () => ({
      searchFields: ['invoiceNumber', 'title'],
      searchPlaceholder: t('common.dataTable.searchPlaceholder'),
      filters: [
        {
          type: 'dropdown',
          field: 'status',
          label: t('common.filters.status'),
          options: [
            { label: t('sales.table.status.draft' as never), value: 'draft' },
            { label: t('sales.table.status.pending' as never), value: 'pending' },
            { label: t('sales.table.status.partial' as never), value: 'partial' },
            { label: t('sales.table.status.paid' as never), value: 'paid' },
            { label: t('sales.table.status.overdue' as never), value: 'overdue' },
            { label: t('sales.table.status.cancelled' as never), value: 'cancelled' }
          ]
        },
        {
          type: 'date',
          field: 'createdAt',
          label: t('sales.table.columns.createdAt' as never)
        }
      ]
    }),
    [t]
  );
  const handleTabFilterChange = (value: string) => {
    const nextTab = value as InvoiceTabFilter;
    if (nextTab === tabFilter) {
      return;
    }
    navigate({
      to: '/sales',
      search: (prev) => ({ ...prev, tab: nextTab })
    });
  };

  const invoices = invoicesQuery.data?.data ?? [];

  return {
    columns,
    data: invoices,
    tabs,
    labels,
    filtersConfig,
    tabFilter,
    handleTabFilterChange,
    expandedRows,
    toggleRowExpansion,
    isRowExpanded,
    canExpand,
    isLoading: invoicesQuery.isLoading,
    isError: invoicesQuery.isError,
    error: invoicesQuery.error,
    refetch: invoicesQuery.refetch
  };
}
