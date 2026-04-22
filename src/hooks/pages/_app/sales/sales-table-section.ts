import { type MouseEvent, type PointerEvent, useCallback } from 'react';
import type { InvoiceListItem } from '@/lib/domain-types/invoices';
import { useQueryClient } from '@/lib/react-query-compat';
import { useDeleteInvoiceDialog } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { usePaymentDetailsDialog } from '@/hooks/pages/_app/sales/payment-details-dialog';
import { prefetchInvoiceThenOpenPaymentDialogForSales } from '@/hooks/pages/_app/sales/payment-dialog';
import { useSalesTable } from '@/hooks/pages/_app/sales/sales-table';
import { cn } from '@/utils/common/cn';

interface UseSalesTableSectionOptions {
  onOpenExportDialog?: () => void;
}

export type SalesTableSectionHook = ReturnType<typeof useSalesTableSection>;

export function useSalesTableSection(options: UseSalesTableSectionOptions) {
  const queryClient = useQueryClient();
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const salesTable = useSalesTable({
    onDeleteInvoice: deleteInvoiceDialog.openDialog,
    onOpenExportDialog: options.onOpenExportDialog
  });
  const paymentDetailsDialog = usePaymentDetailsDialog();

  const openPaymentDetailsDialog = paymentDetailsDialog.openDialog;
  const handleRowClick = useCallback(
    (invoice: InvoiceListItem) => {
      if (invoice.status === 'paid') {
        openPaymentDetailsDialog(invoice);
      } else {
        prefetchInvoiceThenOpenPaymentDialogForSales(queryClient, invoice);
      }
    },
    [openPaymentDetailsDialog, queryClient]
  );

  const isInvoiceRowClickable = useCallback(
    (invoice: InvoiceListItem) => invoice.status !== 'cancelled',
    []
  );

  const handleRowHover = useCallback(
    (_invoice: InvoiceListItem) => undefined,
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
        invoice.status === 'cancelled' && 'opacity-60',
        isRowExpanded(invoice.id) && 'bg-background-surface/20'
      ),
    [isRowExpanded]
  );

  const isInvoiceRowExpanded = useCallback(
    (invoice: InvoiceListItem) => isRowExpanded(invoice.id),
    [isRowExpanded]
  );

  return {
    deleteInvoiceDialog,
    paymentDetailsDialog,
    salesTable,
    handleRowClick,
    handleRowHover,
    isInvoiceRowClickable,
    shouldIgnoreInvoiceRowClick,
    getInvoiceRowClassName,
    isInvoiceRowExpanded
  };
}
