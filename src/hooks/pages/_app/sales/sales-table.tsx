import type { ReactNode } from 'react';
import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type {
  GetInvoicesQueryParams,
  InvoiceListItem,
  InvoicePayment,
  InvoiceSortBy,
  InvoiceStatus
} from '@/api/invoices/types';
import {
  CalendarCheckIcon,
  CaretDownIcon,
  CaretRightIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  FileArrowDownIcon,
  PencilSimpleIcon,
  PercentIcon,
  ProhibitIcon,
  ReceiptIcon,
  StarIcon,
  TrashIcon,
  UserIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { DATA_TABLE_SKELETONS } from '@/components/common/data-table/data-table-skeleton-presets';
import { TruncateText } from '@/components/common/truncate-text';
import { downloadInvoice as previewInvoice } from '@/components/pages/_app/sales/download-invoice';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { useInvoiceFilterFields } from '@/hooks/pages/_app/sales/filter-fields';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';

const INVOICES_SORT_MAPPING: ColumnSortMapping<InvoiceSortBy> = {
  invoiceNumber: 'invoiceNumber',
  patient: 'patientName',
  address: 'address',
  createdAt: 'createdAt',
  totalAmount: 'totalAmount',
  balance: 'balance',
  status: 'status'
};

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
export interface PaymentRecord {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethodType;
  receiptNumber: string;
}

function getPatientFullName(patient: InvoiceListItem['patient']): string {
  if (!patient) return '-';

  return patient.fullName;
}

function pickDentistName(value: unknown): string | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const dentistName = (value as { dentistName?: unknown }).dentistName;
  if (typeof dentistName !== 'string') {
    return null;
  }

  const normalized = dentistName.trim();

  return normalized.length > 0 ? normalized : null;
}

function getInvoiceDentistName(invoice: InvoiceListItem): string {
  const invoiceRecord = invoice as Record<string, unknown>;

  const directVisitName = pickDentistName(invoiceRecord.visit);
  if (directVisitName) {
    return directVisitName;
  }

  const visits = Array.isArray(invoiceRecord.visits)
    ? invoiceRecord.visits
    : [];
  for (const visit of visits) {
    const dentistName = pickDentistName(visit);
    if (dentistName) {
      return dentistName;
    }
  }

  const visitDetails = invoiceRecord.visitDetails;
  if (Array.isArray(visitDetails)) {
    for (const detail of visitDetails) {
      const dentistName = pickDentistName(detail);
      if (dentistName) {
        return dentistName;
      }
    }
  } else {
    const dentistName = pickDentistName(visitDetails);
    if (dentistName) {
      return dentistName;
    }
  }

  return '-';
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

export type InvoicesTableHook = ReturnType<typeof useInvoicesTable>;

interface UseInvoicesTableOptions {
  onDeleteInvoice?: (invoice: InvoiceListItem) => void;
  patientId?: string;
  status?: InvoiceStatus;
  initialFilterParam?: string;
  onFiltersChange?: (encoded: string | undefined) => void;
}

interface UseSalesTableOptions {
  onDeleteInvoice?: (invoice: InvoiceListItem) => void;
  onOpenExportDialog?: () => void;
}

export function useInvoicesTable(options?: UseInvoicesTableOptions) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const { hasPermission, hasAnyPermission } = usePermissions();
  const canCancelInvoice = hasPermission(PERMISSIONS.INVOICES_CANCEL);
  const canReadPatient = hasPermission(PERMISSIONS.PATIENTS_READ);
  const canReadVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_READ,
    PERMISSIONS.OTHER_VISITS_READ
  ]);
  const invoiceFilterFields = useInvoiceFilterFields();
  const serverFilters = useServerAdvancedFilters({
    fields: invoiceFilterFields,
    feature: 'sales',
    initialFilterParam: options?.initialFilterParam,
    onFiltersChange: options?.onFiltersChange
  });
  const serverSort = useServerSort(INVOICES_SORT_MAPPING);

  const onDeleteInvoice = options?.onDeleteInvoice;

  const queryParams = useMemo(() => {
    const params: GetInvoicesQueryParams = {
      include: 'payments,visitDetails'
    };
    if (options?.patientId) {
      params.patientId = options.patientId;
    }
    if (options?.status) {
      params.status = options.status;
    }
    if (search) {
      params.search = search;
    }
    if (serverFilters.serializedFilter) {
      params.filter = serverFilters.serializedFilter;
    }
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return params;
  }, [
    options?.patientId,
    options?.status,
    search,
    serverFilters.serializedFilter,
    serverSort.sortParams
  ]);

  const shouldFetch = options?.patientId ? Boolean(options.patientId) : true;
  const invoicesQuery = api.invoices.hooks.useGetInvoices(queryParams, {
    enabled: shouldFetch
  });

  const toggleRowExpansion = useCallback((rowId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }

      return next;
    });
  }, []);

  const isRowExpanded = useCallback(
    (rowId: string) => expandedRows.has(rowId),
    [expandedRows]
  );

  const canExpand = useCallback(
    (invoice: InvoiceListItem) =>
      invoice.status === 'paid' || invoice.status === 'partial',
    []
  );

  const handlePreview = useCallback(
    async (invoice: InvoiceListItem) => {
      try {
        await previewInvoice(invoice, queryClient);
      } catch (error) {
        console.error('Failed to preview invoice PDF:', error);
      }
    },
    [queryClient]
  );

  const handleNavigateToPatient = useCallback(
    (invoice: InvoiceListItem) => {
      if (!invoice.patientId) {
        return;
      }
      navigate({
        to: '/patients/$patientId',
        params: { patientId: invoice.patientId },
        search: { tab: 'patient-information' }
      });
    },
    [navigate]
  );

  const handleNavigateToVisit = useCallback(
    (invoice: InvoiceListItem) => {
      if (!invoice.patientId || !invoice.visitId) {
        return;
      }
      navigate({
        to: '/patients/$patientId',
        params: { patientId: invoice.patientId },
        search: { tab: 'teeth-diagram', visitId: invoice.visitId }
      });
    },
    [navigate]
  );

  const columns: ColumnDef<InvoiceListItem>[] = [
    {
      accessorKey: 'invoiceNumber',
      header: t('sales.table.columns.invoiceNumber'),
      meta: DATA_TABLE_SKELETONS.stacked(['5.5rem', '3.25rem']),
      cell: (info) => {
        const invoice = info.row.original;
        const isNew = isNewInvoice(invoice.createdAt);

        return (
          <div className="flex items-center gap-2">
            <TruncateText
              dir="ltr"
              className="text-text-primary max-w-32 font-medium"
            >
              {invoice.invoiceNumber}
            </TruncateText>
            {isNew && (
              <Badge variant="secondary" icon={<StarIcon weight="fill" />}>
                {t('sales.table.newBadge')}
              </Badge>
            )}
          </div>
        );
      }
    },
    {
      accessorKey: 'patient',
      header: t('sales.table.columns.patientName'),
      meta: DATA_TABLE_SKELETONS.avatarText(),
      cell: (info) => {
        const invoice = info.row.original;
        const patientName = getPatientFullName(invoice.patient);

        return (
          <div className="flex items-center gap-3">
            <UserAvatar name={patientName} size="md" />
            <TruncateText className="font-medium text-secondary-foreground">
              {patientName}
            </TruncateText>
          </div>
        );
      }
    },
    {
      id: 'dentist',
      header: t('common.dentist'),
      meta: DATA_TABLE_SKELETONS.text(['62%']),
      enableSorting: false,
      cell: (info) => (
        <TruncateText className="text-text-secondary block max-w-40">
          {getInvoiceDentistName(info.row.original)}
        </TruncateText>
      )
    },
    {
      accessorKey: 'address',
      header: t('sales.table.columns.address'),
      meta: DATA_TABLE_SKELETONS.text(['72%']),
      cell: (info) => {
        const invoice = info.row.original;
        const address = invoice.patient?.address;

        return (
          <TruncateText className="text-text-secondary block max-w-48">
            {address || '-'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'createdAt',
      header: t('sales.table.columns.createdAt'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.text(['5.75rem'])
      },
      cell: (info) => (
        <span className="text-text-primary">
          {formatDate(i18n.language, info.getValue<string>())}
        </span>
      )
    },
    {
      accessorKey: 'totalAmount',
      header: t('sales.table.columns.totalAmount'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.currency()
      },
      cell: (info) => (
        <span className="text-text-primary font-medium">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'balance',
      header: t('sales.table.columns.balance'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.currency()
      },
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
      header: t('sales.table.columns.status'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.badge(['5rem'])
      },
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
            {t(`sales.table.status.${status}`)}
          </Badge>
        );
      }
    },
    {
      id: 'actions',
      header: '',
      enableSorting: false,
      meta: {
        actionsWidth: 132,
        ...DATA_TABLE_SKELETONS.iconActions()
      }
    }
  ];

  const tabs: DataTableTabsConfig<InvoiceListItem> = {
    field: 'status',
    tabs: [
      { label: t('sales.table.tabs.draft'), value: 'draft' },
      { label: t('sales.table.tabs.pending'), value: 'pending' },
      { label: t('sales.table.tabs.partial'), value: 'partial' },
      { label: t('sales.table.tabs.paid'), value: 'paid' },
      { label: t('sales.table.tabs.overdue'), value: 'overdue' },
      { label: t('sales.table.tabs.cancelled'), value: 'cancelled' }
    ]
  };

  const labels = {
    allTabLabel: t('sales.table.tabs.all'),
    entriesKey: 'sales.table.labels.entries',
    documentsKey: 'sales.table.labels.documents',
    entriesIcon: ReceiptIcon,
    previousLabel: t('sales.table.labels.previous'),
    nextLabel: t('sales.table.labels.next'),
    emptyTitle: t('sales.table.labels.emptyMessage'),
    emptyDescription: t('sales.table.labels.emptyDescription'),
    emptyIcon: ReceiptIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.invoices')
  };

  const rowActions: DataTableRowActionsConfig<InvoiceListItem> = useMemo(
    () => ({
      mode: 'inline',
      inlineStyle: 'icon',
      enableRowContextMenu: true,
      actionsColumnWidth: 132,
      getActions: (invoice) => {
        const canDelete =
          Boolean(onDeleteInvoice) &&
          invoice.status !== 'cancelled' &&
          invoice.status !== 'paid' &&
          parseNumeric(invoice.paidAmount) === 0 &&
          canCancelInvoice;
        const canOpenPatientDetails =
          canReadPatient && Boolean(invoice.patientId);
        const canOpenVisit =
          canReadPatient &&
          canReadVisit &&
          Boolean(invoice.patientId && invoice.visitId);
        const canExpandRow = canExpand(invoice);
        const expanded = expandedRows.has(invoice.id);
        const hasSubTableItems = (invoice.payments?.length ?? 0) > 0;
        const showExpandedIcon = expanded && hasSubTableItems;

        return [
          ...(canOpenVisit
            ? [
                {
                  key: 'viewVisit',
                  label: t('bigCalendar.navigateToVisit.confirm'),
                  icon: CalendarCheckIcon,
                  hideInInline: true,
                  onClick: () => handleNavigateToVisit(invoice)
                }
              ]
            : []),
          {
            key: 'preview',
            label: t('sales.table.actions.preview'),
            icon: EyeIcon,
            inlineButtonClassName:
              'text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50',
            onClick: () => {
              void handlePreview(invoice);
            }
          },
          {
            key: 'togglePayments',
            label: t('sales.table.actions.togglePayments'),
            icon: showExpandedIcon ? (
              <CaretDownIcon className="size-5" weight="bold" />
            ) : (
              <CaretRightIcon className="size-5 rtl:rotate-180" weight="bold" />
            ),
            hideInDropdown: true,
            disabled: !canExpandRow,
            inlineButtonClassName: canExpandRow
              ? 'text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50'
              : 'text-text-tertiary/50',
            onClick: () => {
              if (!canExpandRow) {
                return;
              }
              toggleRowExpansion(invoice.id);
            }
          },
          ...(canOpenPatientDetails
            ? [
                {
                  key: 'viewPatient',
                  label: t('bigCalendar.eventActions.viewPatient'),
                  icon: UserIcon,
                  hideInInline: true,
                  onClick: () => handleNavigateToPatient(invoice)
                }
              ]
            : []),
          ...(canDelete
            ? [
                {
                  key: 'delete',
                  label: t('sales.table.actions.delete'),
                  icon: TrashIcon,
                  destructive: true,
                  hideInInline: true,
                  onClick: () => onDeleteInvoice?.(invoice)
                }
              ]
            : [])
        ];
      }
    }),
    [
      canCancelInvoice,
      canExpand,
      canReadPatient,
      canReadVisit,
      expandedRows,
      handlePreview,
      handleNavigateToPatient,
      handleNavigateToVisit,
      onDeleteInvoice,
      t,
      toggleRowExpansion
    ]
  );

  const invoices = invoicesQuery.data?.data ?? [];

  return {
    columns,
    data: invoices,
    tabs,
    labels,
    rowActions,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    expandedRows,
    toggleRowExpansion,
    isRowExpanded,
    canExpand,
    isLoading: invoicesQuery.isLoading,
    isFetching: invoicesQuery.isFetching,
    isError: invoicesQuery.isError,
    error: invoicesQuery.error,
    refetch: invoicesQuery.refetch,
    serverSort
  };
}

export function useSalesTable(options?: UseSalesTableOptions) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/sales' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const canReadAnyExports = hasPermission(PERMISSIONS.INVOICES_READ);

  const statusParam =
    tabFilter === 'all' ? undefined : (tabFilter as InvoiceStatus);

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/sales',
        to: '/sales',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const invoicesTable = useInvoicesTable({
    onDeleteInvoice: options?.onDeleteInvoice,
    status: statusParam,
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const handleTabFilterChange = (value: string) => {
    const nextTab = value as InvoiceTabFilter;
    if (nextTab === tabFilter) {
      return;
    }
    navigate({
      to: '/sales',
      search: (prev) => ({
        ...prev,
        tab: nextTab === DEFAULT_TAB_FILTER ? undefined : nextTab
      })
    });
  };

  const action: DataTableAction | null =
    options?.onOpenExportDialog && canReadAnyExports
      ? {
          label: t('reports.actions.export'),
          icon: FileArrowDownIcon,
          onClick: options.onOpenExportDialog
        }
      : null;

  return {
    ...invoicesTable,
    action,
    tabFilter,
    handleTabFilterChange
  };
}
