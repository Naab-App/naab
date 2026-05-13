import { DeleteInvoiceDialog } from '@/components/dialogts/common/delete-invoice-dialog';
import { ExportDialog } from '@/components/dialogts/common/export-dialog';
import { PaymentDetailsDialog } from '@/components/dialogts/pages/_app/payment-details-dialog';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useSalesTableSection } from '@/hooks/pages/_app/sales/sales-table-section';

export function SalesPage() {
  const exportDialog = useExportDialog({
    defaultEntityType: 'invoices'
  });
  const salesTableSection = useSalesTableSection({
    onOpenExportDialog: exportDialog.openDialog
  });

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex gap-y-6 pt-6 w-full shrink-0 mb-3">
        <SalesStatsSection />
      </div>
      <div className="flex-1 min-h-0">
        <SalesTableSection salesTableSection={salesTableSection} />
      </div>
      <ExportDialog exportDialog={exportDialog} />
      <DeleteInvoiceDialog
        deleteInvoiceDialog={salesTableSection.deleteInvoiceDialog}
      />
      <PaymentDetailsDialog
        paymentDetailsDialog={salesTableSection.paymentDetailsDialog}
      />
    </div>
  );
}
