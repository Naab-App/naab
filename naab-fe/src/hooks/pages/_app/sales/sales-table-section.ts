import { useCallback, useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDeleteInvoiceDialog } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { invoiceHasTreatments } from '@/hooks/pages/_app/sales/invoice-has-treatments';
import { useInvoiceDataTableRowInteractions } from '@/hooks/pages/_app/sales/invoice-data-table-row-interactions';
import { usePaymentDetailsDialog } from '@/hooks/pages/_app/sales/payment-details-dialog';
import { openPaymentDialogForSalesInvoice } from '@/hooks/pages/_app/sales/payment-dialog';
import { useSalesPage } from '@/hooks/pages/_app/sales/sales-page';

interface SalesTableSectionPropsHook {
  onOpenExportDialog?: () => void;
}

export type SalesTableSectionHook = ReturnType<typeof useSalesTableSection>;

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
      salesTable.prefetchInvoiceDetail(invoice);
    },
    [salesTable.prefetchInvoiceDetail]
  );
  const invoiceRowInteractions = useInvoiceDataTableRowInteractions(
    salesTable.isRowExpanded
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
      shouldIgnoreRowClick: invoiceRowInteractions.shouldIgnoreInvoiceRowClick,
      getRowClassName: invoiceRowInteractions.getInvoiceRowClassName,
      isRowExpanded: invoiceRowInteractions.isInvoiceRowExpanded,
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
      handleRowClick,
      handleRowHover,
      invoiceRowInteractions.getInvoiceRowClassName,
      invoiceRowInteractions.isInvoiceRowExpanded,
      invoiceRowInteractions.shouldIgnoreInvoiceRowClick,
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
      salesTable.tabs
    ]
  );

  return {
    deleteInvoiceDialog,
    paymentDetailsDialog,
    dataTablePageProps
  };
}
