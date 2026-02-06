import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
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
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import type { DataTableTabsConfig } from '@/@types/common/data-table';
import { api } from '@/api';
import type {
  GetInvoicesQueryParams,
  InvoiceListItem,
  InvoicePayment,
  InvoiceStatus
} from '@/api/invoices/types';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PERMISSIONS } from '@/constants/core/permissions';
import { getSortingParams, usePermissions } from '@/hooks/common';
import { cn, formatCurrency, formatDate } from '@/utils/common';
import { downloadInvoice } from '@/utils/pages/sales';
import { TruncateText } from '@/components/common';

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
const DEFAULT_PAGE_SIZE = 10;

const invoiceSortFieldMap = {
  invoiceNumber: 'invoiceNumber',
  patient: 'patientName',
  address: 'address',
  createdAt: 'createdAt',
  totalAmount: 'totalAmount',
  balance: 'balance',
  status: 'status'
} as const;

type InvoiceSortField = 'createdAt' | 'invoiceNumber' | 'totalAmount' | 'balance' | 'status' | 'patientName' | 'address';

export type SalesTableHook = ReturnType<typeof useSalesTable>;

export type InvoicesTableHook = ReturnType<typeof useInvoicesTable>;

interface UseInvoicesTableOptions {
  onDeleteInvoice?: (invoice: InvoiceListItem) => void;
  patientId?: string;
  statusFilter?: InvoiceStatus;
}

interface UseSalesTableOptions {
  onDeleteInvoice?: (invoice: InvoiceListItem) => void;
}

export function useInvoicesTable(options?: UseInvoicesTableOptions) {
  const { t, i18n } = useTranslation();
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [sorting, setSorting] = useState<SortingState>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { hasPermission } = usePermissions();
  const canCancelInvoice = hasPermission(PERMISSIONS.INVOICES_CANCEL);

  const sortingParams = getSortingParams<InvoiceSortField>(sorting, invoiceSortFieldMap);
  const statusFilter = options?.statusFilter;
  const normalizedSearchTerm = searchTerm.trim();

  useEffect(() => {
    setPage(1);
  }, [statusFilter, options?.patientId]);
  const queryParams = useMemo(() => {
    const params: GetInvoicesQueryParams = {
      include: 'payments,appointments',
      page,
      limit: pageSize
    };
    if (statusFilter) {
      params.status = statusFilter;
    }
    if (options?.patientId) {
      params.patientId = options.patientId;
    }
    if (normalizedSearchTerm) {
      params.search = normalizedSearchTerm;
    }
    if (sortingParams.sortBy) {
      params.sortBy = sortingParams.sortBy;
      params.sortOrder = sortingParams.sortOrder;
    }
    return params;
  }, [
    statusFilter,
    options?.patientId,
    sortingParams.sortBy,
    sortingParams.sortOrder,
    normalizedSearchTerm,
    page,
    pageSize
  ]);
  const shouldFetch = options?.patientId ? Boolean(options.patientId) : true;
  const invoicesQuery = api.invoices.hooks.useGetInvoices(queryParams, {
    enabled: shouldFetch
  });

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

  const handleDownload = async (invoice: InvoiceListItem) => {
    try {
      await downloadInvoice(invoice);
    } catch (error) {
      console.error('Failed to download invoice:', error);
    }
  };

  const columns: ColumnDef<InvoiceListItem>[] = [
    {
      accessorKey: 'invoiceNumber',
      header: t('sales.table.columns.invoiceNumber' as never),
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
      accessorKey: 'address',
      header: t('sales.table.columns.address' as never),
      meta: { hideOnMobile: true },
      cell: (info) => {
        const invoice = info.row.original;
        const address = invoice.patient?.address;
        return (
          <TruncateText
            className="text-text-secondary block max-w-48"
            title={address ?? undefined}
          >
            {address || '-'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'title',
      header: t('sales.table.columns.title' as never),
      enableSorting: false,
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
      meta: { hideOnMobile: true },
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
          { variant: BadgeVariant; icon: ReactNode }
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
      enableSorting: false,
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
              canCancelInvoice && (
                <Button
                  variant="ghost"
                  size="equal"
                  className="size-9 text-text-secondary hover:text-destructive hover:bg-destructive/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    options.onDeleteInvoice?.(invoice);
                  }}
                  title={t('sales.table.actions.delete' as never)}
                >
                  <TrashIcon className="size-5" weight="bold" />
                </Button>
              )}
            <Button
              variant="ghost"
              size="equal"
              className="size-9 text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50"
              onClick={(e) => {
                e.stopPropagation();
                handleDownload(invoice);
              }}
              title={t('sales.table.actions.download' as never)}
            >
              <DownloadSimpleIcon className="size-5" weight="bold" />
            </Button>
            <Button
              variant="ghost"
              size="equal"
              className={cn(
                'size-9',
                canExpandRow
                  ? 'text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50'
                  : 'text-text-tertiary/50'
              )}
              onClick={(e) => {
                e.stopPropagation();
                if (canExpandRow) {
                  toggleRowExpansion(invoice.id);
                }
              }}
              disabled={!canExpandRow}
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
            </Button>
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
    entriesKey: 'sales.table.labels.entries',
    documentsKey: 'sales.table.labels.documents',
    entriesIcon: ReceiptIcon,
    previousLabel: t('sales.table.labels.previous' as never),
    nextLabel: t('sales.table.labels.next' as never),
    emptyTitle: t('sales.table.labels.emptyMessage' as never),
    emptyDescription: t('sales.table.labels.emptyDescription' as never),
    emptyIcon: ReceiptIcon
  };

  const searchFields: (keyof InvoiceListItem)[] = ['invoiceNumber', 'title'];

  const invoices = invoicesQuery.data?.data ?? [];
  const handleSortingChange = (newSorting: SortingState) => {
    setSorting(newSorting);
    setPage(1);
  };
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };
  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
  };
  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
  };

  return {
    columns,
    data: invoices,
    tabs,
    labels,
    searchFields,
    expandedRows,
    toggleRowExpansion,
    isRowExpanded,
    canExpand,
    isLoading: invoicesQuery.isLoading,
    isFetching: invoicesQuery.isFetching,
    isError: invoicesQuery.isError,
    error: invoicesQuery.error,
    refetch: invoicesQuery.refetch,
    onSortingChange: handleSortingChange,
    initialSorting: sorting,
    onSearchChange: handleSearchChange,
    serverPagination: {
      page,
      pageSize,
      total: invoicesQuery.data?.meta?.total,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange
    }
  };
}

export function useSalesTable(options?: UseSalesTableOptions) {
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/sales' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;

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
  const invoicesTable = useInvoicesTable({
    onDeleteInvoice: options?.onDeleteInvoice,
    statusFilter
  });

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

  return {
    ...invoicesTable,
    tabFilter,
    handleTabFilterChange
  };
}
