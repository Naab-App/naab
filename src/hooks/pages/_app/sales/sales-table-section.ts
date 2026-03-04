import { type MouseEvent, useCallback } from 'react';
import type { InvoiceListItem } from '@/api/invoices/types';
import { useDeleteInvoiceDialog } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { usePaymentDetailsDialog } from '@/hooks/pages/_app/sales/payment-details-dialog';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { useSalesTable } from '@/hooks/pages/_app/sales/sales-table';
import { cn } from '@/utils/common/cn';

interface UseSalesTableSectionOptions {
  onOpenExportDialog?: () => void;
}

export type SalesTableSectionHook = ReturnType<typeof useSalesTableSection>;

export function useSalesTableSection(options: UseSalesTableSectionOptions) {
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const salesTable = useSalesTable({
    onDeleteInvoice: deleteInvoiceDialog.openDialog,
    onOpenExportDialog: options.onOpenExportDialog
  });
  const paymentDialog = usePaymentDialog();
  const paymentDetailsDialog = usePaymentDetailsDialog();

  const openPaymentDialog = paymentDialog.openDialog;
  const openPaymentDetailsDialog = paymentDetailsDialog.openDialog;
  const handleRowClick = useCallback(
    (invoice: InvoiceListItem) => {
      if (invoice.status === 'paid') {
        openPaymentDetailsDialog(invoice);
      } else {
        openPaymentDialog(invoice);
      }
    },
    [openPaymentDialog, openPaymentDetailsDialog]
  );

  const isInvoiceRowClickable = useCallback(
    (invoice: InvoiceListItem) => invoice.status !== 'cancelled',
    []
  );

  const shouldIgnoreInvoiceRowClick = useCallback(
    (_invoice: InvoiceListItem, event: MouseEvent<HTMLTableRowElement>) => {
      const target = event.target as HTMLElement;

      return target.closest('button') !== null;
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
    isInvoiceRowClickable,
    shouldIgnoreInvoiceRowClick,
    getInvoiceRowClassName,
    isInvoiceRowExpanded
  };
}
