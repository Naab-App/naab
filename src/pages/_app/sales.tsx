import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useSalesTableSection } from '@/hooks/pages/_app/sales/sales-table-section';

const LazyExportDialog = lazy(() =>
  import('@/components/dialogts/common/export-dialog/export-dialog').then(
    (module) => ({
      default: module.ExportDialog
    })
  )
);
const LazyDeleteInvoiceDialog = lazy(() =>
  import('@/components/dialogts/common/delete-invoice-dialog/delete-invoice-dialog').then(
    (module) => ({
      default: module.DeleteInvoiceDialog
    })
  )
);
const LazyPaymentDetailsDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/sales/sales-dialog/payment-details-dialog').then(
    (module) => ({
      default: module.PaymentDetailsDialog
    })
  )
);

export function SalesPage() {
  const exportDialog = useExportDialog({
    defaultEntityType: 'invoices',
    hideEntityTypeSelector: true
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
      <DeferredLazyRender isOpen={exportDialog.isOpen} keepMountedAfterOpen>
        <LazyExportDialog exportDialog={exportDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={salesTableSection.deleteInvoiceDialog.isOpen}
        keepMountedAfterOpen
      >
        <LazyDeleteInvoiceDialog
          deleteInvoiceDialog={salesTableSection.deleteInvoiceDialog}
        />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={salesTableSection.paymentDetailsDialog.isOpen}
        keepMountedAfterOpen
      >
        <LazyPaymentDetailsDialog
          paymentDetailsDialog={salesTableSection.paymentDetailsDialog}
        />
      </DeferredLazyRender>
    </div>
  );
}
