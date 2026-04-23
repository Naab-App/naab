import type { ReactNode } from 'react';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  GetInvoicesQueryParams,
  InvoiceListItem,
  InvoiceListResponse,
  InvoicePayment,
  InvoiceSortBy,
  InvoiceStatus
} from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import {
  CalendarCheckIcon,
  CaretDownIcon,
  CaretRightIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  PencilSimpleIcon,
  PercentIcon,
  ProhibitIcon,
  ReceiptIcon,
  StarIcon,
  TrashIcon,
  UserIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { downloadInvoice as previewInvoice } from '@/lib/pages/_app/sales/download-invoice';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { getInvoiceFilterFields } from '@/constants/pages/_app/sales/filter-fields';
import { formatCurrency } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';

const INVOICES_SORT_MAPPING: ColumnSortMapping<InvoiceSortBy> = {
  invoiceNumber: 'invoiceNumber',
  patient: 'patientName',
  dentist: 'dentistName',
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
  isReadOnly?: boolean;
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
  const invoiceRecord = invoice as unknown as Record<string, unknown>;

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

function invoiceHasOrderItemsForPreview(invoice: InvoiceListItem): boolean {
  return (invoice.treatments?.length ?? 0) > 0;
}

export const DEFAULT_SALES_TAB_FILTER: InvoiceTabFilter = 'all';

interface InvoicesTablePropsHook {
  onDeleteInvoice?: (invoice: InvoiceListItem) => void;
  patientId?: string;
  status?: InvoiceStatus;
  initialFilterParam?: string;
  onFiltersChange?: (encoded: string | undefined) => void;
}

export function useInvoicesTable(props?:InvoicesTablePropsHook) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    authedQuerySkip ? 'skip' : {}
  );
  const previousInvoicesRef = useRef<InvoiceListResponse | undefined>(
    undefined
  );
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const { isMobile } = useBreakpoint();
  const invoiceFilterFields = useMemo(
    () => getInvoiceFilterFields(t),
    [t]
  );
  const tableFilters = useServerAdvancedFilters({
    fields: invoiceFilterFields,
    feature: 'sales',
    initialFilterParam: props?.initialFilterParam,
    onFiltersChange: props?.onFiltersChange
  });
  const tableSort = useTableSort(INVOICES_SORT_MAPPING);

  const onDeleteInvoice = props?.onDeleteInvoice;

  const queryParams = useMemo(() => {
    const params: GetInvoicesQueryParams = {};
    if (props?.patientId) {
      params.patientId = props.patientId;
    }
    if (props?.status) {
      params.status = props.status;
    }
    if (search) {
      params.search = search;
    }
    if (tableFilters.serializedFilter) {
      params.filter = tableFilters.serializedFilter;
    }
    if (tableSort.sortParams.sortBy) {
      params.sortBy = tableSort.sortParams.sortBy;
      params.sortOrder = tableSort.sortParams.sortOrder;
    }

    return params;
  }, [
    props?.patientId,
    props?.status,
    search,
    tableFilters.serializedFilter,
    tableSort.sortParams
  ]);

  const shouldFetch = props?.patientId ? Boolean(props.patientId) : true;
  const invoicesListArgs = useMemo(() => {
    if (!shouldFetch || authedQuerySkip || !activeClinic?.id) {
      return 'skip' as const;
    }

    return castConvexArgs<
      FunctionArgs<typeof convexApi.invoices.listDetailedPage>
    >({
      clinicId: activeClinic.id,
      filter: queryParams.filter,
      limit: queryParams.limit,
      page: queryParams.page,
      patientId: queryParams.patientId,
      search: queryParams.search,
      sortBy: queryParams.sortBy,
      sortOrder: queryParams.sortOrder,
      status: queryParams.status
    });
  }, [
    shouldFetch,
    authedQuerySkip,
    activeClinic?.id,
    queryParams.filter,
    queryParams.limit,
    queryParams.page,
    queryParams.patientId,
    queryParams.search,
    queryParams.sortBy,
    queryParams.sortOrder,
    queryParams.status
  ]);
  const invoicesLive = useQuery(
    convexApi.invoices.listDetailedPage,
    invoicesListArgs
  );
  useEffect(() => {
    if (invoicesLive !== undefined) {
      previousInvoicesRef.current = invoicesLive;
    }
  }, [invoicesLive]);
  const activeClinicLoading = !authedQuerySkip && activeClinic === undefined;
  const listData: InvoiceListResponse | undefined =
    invoicesLive !== undefined
      ? invoicesLive
      : activeClinicLoading
        ? previousInvoicesRef.current
        : undefined;
  const isListLoading =
    shouldFetch &&
    (activeClinicLoading ||
      (invoicesListArgs !== 'skip' && invoicesLive === undefined && !listData));

  const refetch = useCallback(async () => {
    if (!convexClient || invoicesListArgs === 'skip') {
      return { data: listData };
    }
    const data = (await convexClient.query(
      convexApi.invoices.listDetailedPage,
      invoicesListArgs as FunctionArgs<typeof convexApi.invoices.listDetailedPage>
    )) as InvoiceListResponse;

    return { data };
  }, [invoicesListArgs, listData]);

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

  const handlePreview = useCallback(async (invoice: InvoiceListItem) => {
    try {
      await previewInvoice(invoice);
    } catch (error) {
      console.error('Failed to preview invoice PDF:', error);
    }
  }, []);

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
      accessorFn: (row) => getInvoiceDentistName(row),
      header: t('common.dentist'),
      cell: (info) => (
        <TruncateText className="text-text-secondary block max-w-40">
          {info.getValue<string>()}
        </TruncateText>
      )
    },
    {
      accessorKey: 'address',
      header: t('sales.table.columns.address'),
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
      cell: (info) => (
        <span className="text-text-primary">
          {formatDate(i18n.language, info.getValue<string>())}
        </span>
      )
    },
    {
      accessorKey: 'totalAmount',
      header: t('sales.table.columns.totalAmount'),
      cell: (info) => (
        <span className="text-text-primary font-medium">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'balance',
      header: t('sales.table.columns.balance'),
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
      cell: (info) => {
        const status = info.getValue<InvoiceStatus>();
        const statusMeta = {
          draft: {
            variant: 'outline' as const,
            icon: <PencilSimpleIcon weight="bold" />
          },
          pending: { variant: 'warning' as const, icon: <ClockIcon weight="bold" /> },
          partial: { variant: 'default' as const, icon: <PercentIcon weight="bold" /> },
          paid: { variant: 'success' as const, icon: <CheckCircleIcon weight="bold" /> },
          overdue: {
            variant: 'destructive' as const,
            icon: <WarningCircleIcon weight="bold" />
          },
          cancelled: {
            variant: 'secondary' as const,
            icon: <ProhibitIcon weight="bold" />
          }
        } satisfies Record<
          string,
          { variant: BadgeVariant; icon: ReactNode }
        >;
        const meta =
          statusMeta[status as keyof typeof statusMeta] ?? statusMeta.draft;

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
      meta: { actionsWidth: 132 }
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
      enableRowContextMenu: !isMobile,
      actionsColumnWidth: 132,
      getActions: (invoice) => {
        const canDelete =
          Boolean(onDeleteInvoice) && invoice.status !== 'cancelled';
        const canOpenPatientDetails = Boolean(invoice.patientId);
        const canOpenVisit = Boolean(invoice.patientId && invoice.visitId);
        const canExpandRow = canExpand(invoice);
        const expanded = expandedRows.has(invoice.id);
        const hasSubTableItems = (invoice.payments?.length ?? 0) > 0;
        const showExpandedIcon = expanded && hasSubTableItems;
        const canPreviewInvoice = invoiceHasOrderItemsForPreview(invoice);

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
            inlineButtonClassName: canPreviewInvoice
              ? 'text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50'
              : 'text-text-tertiary/50',
            disabled: !canPreviewInvoice,
            disabledReason: canPreviewInvoice
              ? undefined
              : t('sales.table.actions.previewDisabledNoItems'),
            onClick: () => {
              if (!canPreviewInvoice) {
                return;
              }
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
      canExpand,
      expandedRows,
      handlePreview,
      handleNavigateToPatient,
      handleNavigateToVisit,
      isMobile,
      onDeleteInvoice,
      t,
      toggleRowExpansion
    ]
  );

  const invoices = listData?.data ?? [];

  return {
    columns,
    data: invoices,
    tabs,
    labels,
    rowActions,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: setSearch,
    expandedRows,
    toggleRowExpansion,
    isRowExpanded,
    canExpand,
    isLoading: isListLoading,
    isFetching: isListLoading,
    isError: false,
    error: null,
    refetch,
    tableSort
  };
}

