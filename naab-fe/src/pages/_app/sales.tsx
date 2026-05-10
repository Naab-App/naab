import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { PaymentDetailsDialog } from '@/components/dialogts/pages/_app/sales/sales-dialog/payment-details-dialog';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useSalesTableSection } from '@/hooks/pages/_app/sales/sales-table-section';

const loadExportDialogModule = () =>
  import('@/components/dialogts/common/export-dialog/export-dialog');

const loadDeleteInvoiceDialogModule = () =>
  import('@/components/dialogts/common/delete-invoice-dialog/delete-invoice-dialog');

const LazyExportDialog = lazy(() =>
  loadExportDialogModule().then((module) => ({
    default: module.ExportDialog
  }))
);
const LazyDeleteInvoiceDialog = lazy(() =>
  loadDeleteInvoiceDialogModule().then((module) => ({
    default: module.DeleteInvoiceDialog
  }))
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
      <DeferredLazyRender
        isOpen={exportDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadExportDialogModule}
        warmMountAfterIdle
      >
        <LazyExportDialog exportDialog={exportDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={salesTableSection.deleteInvoiceDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadDeleteInvoiceDialogModule}
        warmMountAfterIdle
      >
        <LazyDeleteInvoiceDialog
          deleteInvoiceDialog={salesTableSection.deleteInvoiceDialog}
        />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={salesTableSection.paymentDetailsDialog.isOpen}
        keepMountedAfterOpen
      >
        <PaymentDetailsDialog
          paymentDetailsDialog={salesTableSection.paymentDetailsDialog}
        />
      </DeferredLazyRender>
    </div>
  );
}
