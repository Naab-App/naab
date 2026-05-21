import {
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useMemo
} from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDeleteInvoiceDialog } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { usePaymentDetailsDialog } from '@/hooks/pages/_app/sales/payment-details-dialog';
import { openPaymentDialogForSalesInvoice } from '@/hooks/pages/_app/sales/payment-dialog';
import { useSalesPage } from '@/hooks/pages/_app/sales/sales-page';
import { cn } from '@/utils/common/cn';

interface SalesTableSectionPropsHook {
  onOpenExportDialog?: () => void;
}

export type SalesTableSectionHook = ReturnType<typeof useSalesTableSection>;

function invoiceHasTreatments(invoice: InvoiceListItem): boolean {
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

export function useSalesTableSection(props: SalesTableSectionPropsHook) {
  const { t } = useTranslation();
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const salesTable = useSalesPage({
    onDeleteInvoice: deleteInvoiceDialog.openDialog,
    onOpenExportDialog: props.onOpenExportDialog
  });
  const paymentDetailsDialog = usePaymentDetailsDialog();

  const openPaymentDetailsDialog = paymentDetailsDialog.openDialog;
  const handleRowClick = useCallback(
    (invoice: InvoiceListItem) => {
      if (!invoiceHasTreatments(invoice)) {
        toast.info(t('sales.table.toasts.noTreatmentsNoPayment'));

        return;
      }

      if (invoice.status === 'paid') {
        openPaymentDetailsDialog(invoice);
      } else {
        openPaymentDialogForSalesInvoice(invoice);
      }
    },
    [openPaymentDetailsDialog, t]
  );
  const handleRowHover = useCallback(
    (invoice: InvoiceListItem) => {
      if (!invoiceHasTreatments(invoice)) {
        return;
      }

      salesTable.prefetchInvoiceDetail(invoice);
    },
    [salesTable.prefetchInvoiceDetail]
  );

  const isInvoiceRowClickable = useCallback(
    (_invoice: InvoiceListItem) => true,
    []
  );

  const shouldIgnoreInvoiceRowClick = useCallback(
    (
      _invoice: InvoiceListItem,
      event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>
    ) => {
      const target = event.target as HTMLElement;

      return (
        target.closest(
          'button, a[href], input, select, textarea, [role="button"], [role="menuitem"]'
        ) !== null
      );
    },
    []
  );

  const isRowExpanded = salesTable.isRowExpanded;
  const getInvoiceRowClassName = useCallback(
    (invoice: InvoiceListItem) =>
      cn(
        'hover:bg-background-surface/30',
        isRowExpanded(invoice.id) && 'bg-background-surface/20'
      ),
    [isRowExpanded]
  );

  const isInvoiceRowExpanded = useCallback(
    (invoice: InvoiceListItem) => isRowExpanded(invoice.id),
    [isRowExpanded]
  );
  const dataTablePageProps = useMemo(
    (): Omit<
      DataTablePageProps<InvoiceListItem, unknown, typeof salesTable.tabFilter>,
      'renderExpandedRow'
    > => ({
      tableId: 'sales',
      columns: salesTable.columns,
      data: salesTable.data,
      isLoading: salesTable.isLoading,
      isFetching: salesTable.isFetching,
      tabs: salesTable.tabs,
      action: salesTable.action ?? undefined,
      rowActions: salesTable.rowActions,
      labels: salesTable.labels,
      isSourceEmpty: salesTable.isSourceEmpty,
      isError: salesTable.isError,
      onRetry: salesTable.refetch,
      advancedFilters: salesTable.advancedFilters,
      onSearchChange: salesTable.onSearchChange,
      onRowClick: handleRowClick,
      onRowHover: handleRowHover,
      isRowClickable: isInvoiceRowClickable,
      shouldIgnoreRowClick: shouldIgnoreInvoiceRowClick,
      getRowClassName: getInvoiceRowClassName,
      isRowExpanded: isInvoiceRowExpanded,
      canExpand: salesTable.canExpand,
      highlightedRowId: salesTable.highlightedRowId,
      onHighlightHandled: salesTable.handleHighlightHandled,
      searchResetToken: salesTable.highlightedRowId,
      getRowId: (row) => row.id,
      tabFilter: salesTable.tabFilter,
      onTabFilterChange: salesTable.handleTabFilterChange,
      columnSortMapping: salesTable.tableSort.columnSortMapping,
      onSortingChange: salesTable.tableSort.onSortingChange,
      manualTabFilter: true
    }),
    [
      getInvoiceRowClassName,
      handleRowClick,
      handleRowHover,
      isInvoiceRowClickable,
      isInvoiceRowExpanded,
      salesTable.action,
      salesTable.advancedFilters,
      salesTable.canExpand,
      salesTable.columns,
      salesTable.data,
      salesTable.handleHighlightHandled,
      salesTable.handleTabFilterChange,
      salesTable.highlightedRowId,
      salesTable.isFetching,
      salesTable.isError,
      salesTable.isSourceEmpty,
      salesTable.isLoading,
      salesTable.labels,
      salesTable.onSearchChange,
      salesTable.refetch,
      salesTable.rowActions,
      salesTable.tableSort.columnSortMapping,
      salesTable.tableSort.onSortingChange,
      salesTable.tabFilter,
      salesTable.tabs,
      shouldIgnoreInvoiceRowClick
    ]
  );

  return {
    deleteInvoiceDialog,
    paymentDetailsDialog,
    salesTable,
    dataTablePageProps,
    handleRowClick,
    handleRowHover,
    isInvoiceRowClickable,
    shouldIgnoreInvoiceRowClick,
    getInvoiceRowClassName,
    isInvoiceRowExpanded,
    highlightedInvoiceId: salesTable.highlightedRowId,
    highlightedPaymentId: salesTable.highlightedPaymentId,
    handleHighlightHandled: salesTable.handleHighlightHandled,
    handlePaymentHighlightHandled: salesTable.handlePaymentHighlightHandled
  };
}
