import { lazy, useCallback, useState } from 'react';
import { useLoaderData } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { PatientHeader } from '@/components/pages/_app/patient-detail/patient-header/patient-header';
import { PatientTabs } from '@/components/pages/_app/patient-detail/patient-tabs';
import { GlobalDropOverlay } from '@/components/pages/_app/patient-detail/tab-patient-information/global-drop-overlay';
import { usePatientDetail } from '@/hooks/pages/_app/patient-detail';
import { usePatientAttachmentDropLayer } from '@/hooks/pages/_app/patient-detail/patient-attachment-drop-layer';
import { usePatientHeader } from '@/hooks/pages/_app/patient-detail/patient-header';
import { usePatientInvoicesPage } from '@/hooks/pages/_app/patient-detail/patient-invoices-page';
import { usePatientPrescriptionsPage } from '@/hooks/pages/_app/patient-detail/patient-prescriptions-page';
import { usePrescriptionsTable } from '@/hooks/pages/_app/patient-detail/prescriptions-table';
import { useStandaloneTreatmentDialog } from '@/hooks/pages/_app/patient-detail/standalone-treatment-dialog';
import { useTabPatientInformationPage } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import { useTabTeethDiagram } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import { useTabVisitHistory } from '@/hooks/pages/_app/patient-detail/tab-visit-history';
import { useDialogsStore } from '@/stores/dialogs/store';

const loadPatientDetailDialogsModule = () =>
  import('@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/patient-detail-dialogs');

const LazyPatientDetailDialogs = lazy(() =>
  loadPatientDetailDialogsModule().then((module) => ({
    default: module.PatientDetailDialogs
  }))
);

export function PatientDetailPage() {
  const patientData = useLoaderData({ from: '/_app/patients_/$patientId' });
  const patientDetail = usePatientDetail({ patientData });
  const attachmentDropLayer = usePatientAttachmentDropLayer(patientDetail);
  const patientHeader = usePatientHeader({ patientDetail });
  const patientInformationPage = useTabPatientInformationPage({
    patientDetail,
    attachmentDropLayer
  });
  const tabTeethDiagram = useTabTeethDiagram({ patientDetail });
  const tabVisitHistory = useTabVisitHistory(
    patientDetail.patientId,
    patientDetail.patient?.fullName
  );
  const patientInvoicesPage = usePatientInvoicesPage({ patientDetail });
  const patientPrescriptionsPage = usePatientPrescriptionsPage({
    patientDetail
  });
  const prescriptionsTable = usePrescriptionsTable({
    patientDetail,
    ...patientPrescriptionsPage
  });
  const standaloneTreatmentDialog = useStandaloneTreatmentDialog();
  const [stockItemsDialogOpen, setStockItemsDialogOpen] = useState(false);
  const openStockItemsDialog = useCallback(() => {
    setStockItemsDialogOpen(true);
  }, []);
  const isSendSmsDialogOpen = useDialogsStore((state) =>
    state.isOpen('sendSms')
  );
  const isPatientInformationTab =
    patientDetail.activeTab === 'patient-information';
  const isPatientDetailDialogOpen =
    patientDetail.isUploadDialogOpen ||
    patientDetail.editPatientDialog.isOpen ||
    patientDetail.isEditNotesOpen ||
    patientHeader.isDeletePatientOpen ||
    patientHeader.isQrDialogOpen ||
    patientHeader.isAddToFamilyOpen ||
    patientInformationPage.refundBalanceDialog.isOpen ||
    isSendSmsDialogOpen ||
    patientInformationPage.attachmentsSection.imageDialogOpen ||
    patientInformationPage.attachmentsSection.bulkDeleteDialogOpen ||
    patientInformationPage.patientAttachments.isDeleteDialogOpen ||
    !!tabTeethDiagram.diagram.priceOverrideDialog ||
    stockItemsDialogOpen ||
    tabVisitHistory.deleteVisitDialog.isOpen ||
    patientInvoicesPage.deleteInvoiceDialog.isOpen ||
    prescriptionsTable.dialogOpen ||
    !!prescriptionsTable.deleteTarget ||
    standaloneTreatmentDialog.isOpen;

  if (!patientDetail.isPatientReady) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full">
      {attachmentDropLayer.canViewAttachments && (
        <GlobalDropOverlay
          globalDropOverlay={attachmentDropLayer.globalDropOverlay}
        />
      )}
      <AnimatePresence initial={false}>
        {isPatientInformationTab && (
          <motion.div
            key="patient-header"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <PatientHeader patientHeader={patientHeader} />
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex-1 min-h-0">
        <PatientTabs
          patientDetail={patientDetail}
          patientInformationPage={patientInformationPage}
          tabTeethDiagram={tabTeethDiagram}
          tabVisitHistory={tabVisitHistory}
          patientInvoicesPage={patientInvoicesPage}
          prescriptionsTable={prescriptionsTable}
          standaloneTreatmentDialog={standaloneTreatmentDialog}
          onOpenStockDialog={openStockItemsDialog}
        />
      </div>
      <DeferredLazyRender
        isOpen={isPatientDetailDialogOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadPatientDetailDialogsModule}
        warmMountAfterIdle
      >
        <LazyPatientDetailDialogs
          patientDetail={patientDetail}
          patientHeader={patientHeader}
          attachmentDropLayer={attachmentDropLayer}
          patientInformationPage={patientInformationPage}
          tabTeethDiagram={tabTeethDiagram}
          tabVisitHistory={tabVisitHistory}
          patientInvoicesPage={patientInvoicesPage}
          prescriptionsTable={prescriptionsTable}
          standaloneTreatmentDialog={standaloneTreatmentDialog}
          stockItemsDialogOpen={stockItemsDialogOpen}
          setStockItemsDialogOpen={setStockItemsDialogOpen}
        />
      </DeferredLazyRender>
    </div>
  );
}
