import type { MouseEvent } from 'react';
import type { InvoiceListItem } from '@/api/invoices/types';
import { useDeleteInvoiceDialog } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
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

  const handleRowClick = (invoice: InvoiceListItem) => {
    paymentDialog.openDialog(invoice);
  };

  const isInvoiceRowClickable = (invoice: InvoiceListItem) =>
    invoice.status !== 'cancelled';

  const shouldIgnoreInvoiceRowClick = (
    _invoice: InvoiceListItem,
    event: MouseEvent<HTMLTableRowElement>
  ) => {
    const target = event.target as HTMLElement;

    return target.closest('button') !== null;
  };

  const getInvoiceRowClassName = (invoice: InvoiceListItem) =>
    cn(
      'hover:bg-background-surface/30',
      invoice.status === 'cancelled' && 'opacity-60',
      salesTable.isRowExpanded(invoice.id) && 'bg-background-surface/20'
    );

  const isInvoiceRowExpanded = (invoice: InvoiceListItem) =>
    salesTable.isRowExpanded(invoice.id);

  return {
    deleteInvoiceDialog,
    salesTable,
    handleRowClick,
    isInvoiceRowClickable,
    shouldIgnoreInvoiceRowClick,
    getInvoiceRowClassName,
    isInvoiceRowExpanded
  };
}
