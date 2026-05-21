import type { ReactNode } from 'react';
import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  GetInvoicesQueryParams,
  InvoiceListItem,
  InvoiceResponse,
  InvoiceSortBy,
  InvoiceStatus
} from '@/lib/convex/data/invoices';
import { hooks as invoiceHooks } from '@/lib/convex/data/invoices';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import {
  CalendarCheckIcon,
  CaretDownIcon,
  CaretRightIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  PercentIcon,
  ReceiptIcon,
  StarIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useSingleBranchMode } from '@/hooks/common/default-branch';
import { useInvoicePermissions } from '@/hooks/common/invoice-permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useTableFilterFields } from '@/hooks/common/table-filter-fields';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';
import { formatInvoiceDisplayId } from '@/utils/common/format-invoice-display';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';
import { downloadInvoice as previewInvoice } from '@/utils/pages/sales';

const INVOICES_SORT_MAPPING: ColumnSortMapping<InvoiceSortBy> = {
  invoiceNumber: { field: 'invoiceNumber', type: 'number' },
  patient: 'patientName',
  dentist: 'dentistName',
  branchName: 'branchName',
  createdAt: { field: 'createdAt', type: 'date' },
  totalAmount: { field: 'totalAmount', type: 'number' },
  balance: { field: 'balance', type: 'number' },
  status: 'status'
};

export type InvoiceTabFilter = 'all' | 'pending' | 'partial' | 'paid';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning';

const INVOICE_STATUS_META = {
  pending: {
    variant: 'warning',
    icon: <ClockIcon weight="bold" />
  },
  partial: {
    variant: 'default',
    icon: <PercentIcon weight="bold" />
  },
  paid: {
    variant: 'success',
    icon: <CheckCircleIcon weight="bold" />
  }
} satisfies Record<string, { variant: BadgeVariant; icon: ReactNode }>;

export type PaymentMethodType = string;
export interface PaymentRecord {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethodType;
  receiptNumber: string;
  paidByPatientName: string;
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
  const visitDetails = invoiceRecord.visitDetails;
  const dentistName = [
    invoiceRecord.visit,
    ...(Array.isArray(invoiceRecord.visits) ? invoiceRecord.visits : []),
    ...(Array.isArray(visitDetails) ? visitDetails : [visitDetails])
  ]
    .map(pickDentistName)
    .find((name): name is string => !!name);

  return dentistName ?? '-';
}

function isNewInvoice(createdAt: string): boolean {
  const createdDate = new Date(createdAt);
  const now = new Date();
  const diffInHours =
    (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60);

  return diffInHours < 24;
}

function invoiceHasOrderItemsForPreview(invoice: InvoiceListItem): boolean {
  const invoiceRecord = invoice as InvoiceListItem & {
    hasTreatments?: boolean;
    treatmentCount?: number;
  };

  return (
    invoiceRecord.hasTreatments === true ||
    (invoiceRecord.treatmentCount ?? 0) > 0 ||
    (invoice.treatments?.length ?? 0) > 0
  );
}

export const DEFAULT_SALES_TAB_FILTER: InvoiceTabFilter = 'all';

interface InvoicesTablePropsHook {
  onDeleteInvoice?: (invoice: InvoiceListItem) => void;
  patientId?: string;
  status?: InvoiceStatus;
  initialFilterParam?: string;
  onFiltersChange?: (encoded: string | undefined) => void;
}

export function useInvoicesTable(props?: InvoicesTablePropsHook) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isSingleBranchMode } = useSingleBranchMode();
  const permissions = usePermissions();
  const invoicePermissions = useInvoicePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const { isMobile } = useBreakpoint();
  const tableSort = useTableSort(INVOICES_SORT_MAPPING);

  const onDeleteInvoice = props?.onDeleteInvoice;

  const columns: ColumnDef<InvoiceListItem>[] = useMemo(
    () => [
      {
        accessorKey: 'invoiceNumber',
        header: t('sales.table.columns.invoiceNumber'),
        meta: {
          filterType: 'string',
          filterLabel: t('sales.table.columns.invoiceNumber')
        },
        cell: (info) => {
          const invoice = info.row.original;
          const isNew = isNewInvoice(invoice.createdAt);

          return (
            <div className="flex items-center gap-2">
              <TruncateText
                dir="ltr"
                className="text-text-primary max-w-32 font-medium"
              >
                {formatInvoiceDisplayId(String(invoice.invoiceNumber))}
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
        meta: {
          filterFieldId: 'patientName',
          filterType: 'string',
          filterLabel: t('sales.table.columns.patientName')
        },
        cell: (info) => {
          const invoice = info.row.original;
          const patientName = getPatientFullName(invoice.patient);

          return (
            <div className="flex min-w-0 max-w-48 items-center gap-3">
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
        meta: { filterable: false },
        cell: (info) => (
          <TruncateText className="text-text-secondary block">
            {info.getValue<string>()}
          </TruncateText>
        )
      },
      ...(!isSingleBranchMode
        ? [
            {
              accessorKey: 'branchName',
              header: t('sales.table.columns.branch'),
              meta: { filterable: false },
              cell: (info) => {
                const invoice = info.row.original;
                const branchName = invoice.branchName?.trim();

                return (
                  <TruncateText className="text-text-secondary block max-w-48">
                    {branchName || '-'}
                  </TruncateText>
                );
              }
            } satisfies ColumnDef<InvoiceListItem>
          ]
        : []),
      {
        accessorKey: 'createdAt',
        header: t('sales.table.columns.createdAt'),
        meta: { filterable: false },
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
          filterType: 'number',
          filterLabel: t('sales.table.columns.totalAmount')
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
          filterType: 'number',
          filterLabel: t('sales.table.columns.balance')
        },
        cell: (info) => {
          const balance = info.getValue<number>();
          const colorClass = balance > 0 ? 'text-red-500' : 'text-green-600';

          return (
            <span className={cn('font-medium', colorClass)}>
              {formatCurrency(balance)}
            </span>
          );
        }
      },
      {
        accessorKey: 'status',
        header: t('sales.table.columns.status'),
        meta: {
          filterType: 'enum',
          filterLabel: t('sales.table.columns.status'),
          filterOptions: (['pending', 'partial', 'paid'] as const).map(
            (value) => ({
              label: t(`sales.table.status.${value}`),
              value
            })
          )
        },
        cell: (info) => {
          const status = info.getValue<InvoiceStatus>();
          const meta =
            INVOICE_STATUS_META[status as keyof typeof INVOICE_STATUS_META] ??
            INVOICE_STATUS_META.pending;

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
    ],
    [i18n.language, isSingleBranchMode, t]
  );

  const invoiceFilterFields = useTableFilterFields(columns, []);
  const tableFilters = useServerAdvancedFilters({
    fields: invoiceFilterFields,
    feature: props?.patientId ? 'patient-invoices' : 'sales',
    initialFilterParam: props?.initialFilterParam,
    onFiltersChange: props?.onFiltersChange
  });

  const queryParams = useMemo<GetInvoicesQueryParams>(
    () => ({
      ...(props?.patientId ? { patientId: props.patientId } : {}),
      ...(props?.status ? { status: props.status } : {}),
      ...(search ? { search } : {}),
      ...(tableFilters.serializedFilter
        ? { filter: tableFilters.serializedFilter }
        : {}),
      ...(tableSort.sortParams.sortBy
        ? {
            sortBy: tableSort.sortParams.sortBy,
            sortOrder: tableSort.sortParams.sortOrder
          }
        : {})
    }),
    [
      props?.patientId,
      props?.status,
      search,
      tableFilters.serializedFilter,
      tableSort.sortParams
    ]
  );

  const shouldFetch = props?.patientId ? !!props.patientId : true;
  const invoicesQuery = invoiceHooks.useGetInvoices(queryParams, {
    enabled: shouldFetch,
    errorDisplay: 'inline'
  });
  const sourceQueryParams = useMemo<GetInvoicesQueryParams>(
    () => ({
      ...(props?.patientId ? { patientId: props.patientId } : {}),
      limit: 1
    }),
    [props?.patientId]
  );
  const sourceInvoicesQuery = invoiceHooks.useGetInvoices(sourceQueryParams, {
    enabled: shouldFetch,
    errorDisplay: 'silent'
  });
  const listData = invoicesQuery.data;
  const invoices = listData?.data ?? [];

  const fetchInvoiceDetail = useCallback(
    async (invoice: InvoiceListItem): Promise<InvoiceResponse> => {
      return await queryClient.fetchQuery(invoiceQueries.detail(invoice.id));
    },
    [queryClient]
  );
  const prefetchInvoiceDetail = useCallback(
    (invoice: InvoiceListItem) => {
      void queryClient
        .prefetchQuery(invoiceQueries.detail(invoice.id))
        .catch(() => undefined);
    },
    [queryClient]
  );

  const toggleRowExpansion = useCallback((rowId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      next[next.has(rowId) ? 'delete' : 'add'](rowId);

      return next;
    });
  }, []);
  const expandRow = useCallback((rowId: string) => {
    setExpandedRows((prev) => {
      if (prev.has(rowId)) {
        return prev;
      }

      const next = new Set(prev);
      next.add(rowId);

      return next;
    });
  }, []);

  const isRowExpanded = useCallback(
    (rowId: string) => expandedRows.has(rowId),
    [expandedRows]
  );

  const canExpand = useCallback(
    ({ status }: InvoiceListItem) => status === 'paid' || status === 'partial',
    []
  );

  const handlePreview = useCallback(
    async (invoice: InvoiceListItem) => {
      try {
        const detailedInvoice = await fetchInvoiceDetail(invoice);
        await previewInvoice(detailedInvoice);
      } catch {
        toast.error(t('sales.previewInvoiceError'));
      }
    },
    [fetchInvoiceDetail, t]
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

  const handleNavigateToRelatedRecord = useCallback(
    (invoice: InvoiceListItem) => {
      if (!invoice.patientId) {
        return;
      }

      if (
        !(
          permissions.isPermissionsReady &&
          visitsTreatmentPlansPermissions.canView
        )
      ) {
        handleNavigateToPatient(invoice);

        return;
      }
      if (invoice.treatmentPlanId) {
        navigate({
          to: '/patients/$patientId',
          params: { patientId: invoice.patientId },
          search: {
            tab: 'teeth-diagram',
            visitId: undefined,
            treatmentPlanId: invoice.treatmentPlanId
          }
        });

        return;
      }

      if (!invoice.visitId) {
        return;
      }

      preparePatientVisitHighlight(invoice.visitId);
      navigate({
        to: '/patients/$patientId',
        params: { patientId: invoice.patientId },
        search: {
          tab: 'teeth-diagram',
          visitId: invoice.visitId,
          treatmentPlanId: undefined
        }
      });
    },
    [
      visitsTreatmentPlansPermissions.canView,
      handleNavigateToPatient,
      navigate,
      permissions.isPermissionsReady
    ]
  );

  const tabs: DataTableTabsConfig<InvoiceListItem> = {
    field: 'status',
    tabs: [
      { label: t('sales.table.tabs.pending'), value: 'pending' },
      { label: t('sales.table.tabs.partial'), value: 'partial' },
      { label: t('sales.table.tabs.paid'), value: 'paid' }
    ]
  };

  const labels = {
    allTabLabel: t('sales.table.tabs.all'),
    entriesKey: 'sales.table.labels.entries',
    documentsKey: 'sales.table.labels.documents',
    entriesIcon: ReceiptIcon,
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
          !!onDeleteInvoice &&
          invoicePermissions.canDeleteForDentist(invoice.dentistId);
        const canOpenPatientDetails = !!invoice.patientId;
        const canOpenRelatedRecord =
          permissions.isPermissionsReady &&
          visitsTreatmentPlansPermissions.canView &&
          !!invoice.patientId &&
          !!(invoice.visitId || invoice.treatmentPlanId);
        const canExpandRow = canExpand(invoice);
        const expanded = expandedRows.has(invoice.id);
        const showExpandedIcon = expanded;
        const canPreviewInvoice = invoiceHasOrderItemsForPreview(invoice);

        return [
          ...(canOpenRelatedRecord
            ? [
                {
                  key: 'viewRelatedRecord',
                  label: invoice.treatmentPlanId
                    ? t('sales.table.actions.viewRelatedTreatmentPlan')
                    : t('sales.table.actions.viewRelatedVisit'),
                  icon: CalendarCheckIcon,
                  hideInInline: true,
                  onClick: () => handleNavigateToRelatedRecord(invoice)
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
            hideInDropdown: !canPreviewInvoice,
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
      handleNavigateToRelatedRecord,
      visitsTreatmentPlansPermissions.canView,
      invoicePermissions,
      isMobile,
      onDeleteInvoice,
      permissions.isPermissionsReady,
      t,
      toggleRowExpansion
    ]
  );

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
    expandRow,
    isRowExpanded,
    canExpand,
    isSourceEmpty:
      sourceInvoicesQuery.data !== undefined &&
      sourceInvoicesQuery.data.meta.total === 0,
    isLoading: invoicesQuery.isPending,
    isFetching: invoicesQuery.isFetching,
    isError: invoicesQuery.isError,
    error: invoicesQuery.error,
    refetch: invoicesQuery.refetch,
    tableSort,
    fetchInvoiceDetail,
    prefetchInvoiceDetail
  };
}
