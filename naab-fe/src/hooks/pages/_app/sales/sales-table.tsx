import { useCallback, useMemo, useState } from 'react';
import type {
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  PaymentMethodType,
  PaymentRecord
} from '@/@types/pages/_app/sales/payment-record';
import type {
  GetInvoicesQueryParams,
  InvoiceListItem,
  InvoiceResponse,
  InvoiceSortBy,
  InvoiceStatus
} from '@/lib/convex/data/invoices';
import { hooks as invoiceHooks } from '@/lib/convex/data/invoices';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { ReceiptIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useSingleBranchMode } from '@/hooks/common/default-branch';
import { useInvoicePermissions } from '@/hooks/common/invoice-permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useTableFilterFields } from '@/hooks/common/table-filter-fields';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { buildSalesTableColumns } from '@/hooks/pages/_app/sales/sales-table-columns';
import { buildSalesTableRowActions } from '@/hooks/pages/_app/sales/sales-table-row-actions';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';
import { downloadInvoiceOnDemand as previewInvoice } from '@/utils/pages/_app/sales/download-invoice-loader';

export type { PaymentMethodType, PaymentRecord };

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

  const columns = useMemo(
    () =>
      buildSalesTableColumns({
        t,
        language: i18n.language,
        isSingleBranchMode
      }),
    [i18n.language, isSingleBranchMode, t]
  );

  const invoiceFilterFields = useTableFilterFields(columns);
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

  const rowActions = useMemo(
    () =>
      buildSalesTableRowActions({
        t,
        isMobile,
        expandedRows,
        canExpand,
        onDeleteInvoice,
        invoicePermissions,
        permissions,
        visitsTreatmentPlansPermissions,
        handlePreview,
        handleNavigateToPatient,
        handleNavigateToRelatedRecord,
        toggleRowExpansion
      }),
    [
      canExpand,
      expandedRows,
      handlePreview,
      handleNavigateToPatient,
      handleNavigateToRelatedRecord,
      visitsTreatmentPlansPermissions,
      invoicePermissions,
      isMobile,
      onDeleteInvoice,
      permissions,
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
