import { DeleteInvoiceDialog } from '@/components/dialogts/common/delete-invoice-dialog/delete-invoice-dialog';
import { ExportDialog } from '@/components/dialogts/common/export-dialog/export-dialog';
import { PaymentDetailsDialog } from '@/components/dialogts/pages/_app/sales/sales-dialog/payment-details-dialog';
import type { UseExportDialogHook } from '@/hooks/pages/_app/reports/export-dialog';
import type { SalesTableSectionHook } from '@/hooks/pages/_app/sales/sales-table-section';

interface SalesDialogsProps {
  exportDialog: UseExportDialogHook;
  salesTableSection: SalesTableSectionHook;
}

export function SalesDialogs(props: SalesDialogsProps) {
  return (
    <>
      <ExportDialog exportDialog={props.exportDialog} />
      <DeleteInvoiceDialog
        deleteInvoiceDialog={props.salesTableSection.deleteInvoiceDialog}
      />
      <PaymentDetailsDialog
        paymentDetailsDialog={props.salesTableSection.paymentDetailsDialog}
      />
    </>
  );
}
