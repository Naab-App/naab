import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLoaderData } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';
import { PatientDetailDialogs } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/patient-detail-dialogs';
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
import { prefetchEquipmentStockPickerQueries } from '@/hooks/pages/_app/stock/equipment-stock-picker-prefetch';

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
  const queryClient = useQueryClient();
  const [stockItemsDialogOpen, setStockItemsDialogOpen] = useState(false);
  const resolveEquipmentStockDialogBranchId = useCallback(() => {
    const diagram = tabTeethDiagram.diagram;

    return (
      diagram.selectedVisit?.branchId ?? diagram.branchOptions[0]?.id ?? ''
    );
  }, [tabTeethDiagram.diagram]);
  const prefetchEquipmentStockForDialog = useCallback(() => {
    prefetchEquipmentStockPickerQueries(
      queryClient,
      resolveEquipmentStockDialogBranchId()
    );
  }, [queryClient, resolveEquipmentStockDialogBranchId]);
  const openStockItemsDialog = useCallback(() => {
    prefetchEquipmentStockForDialog();
    setStockItemsDialogOpen(true);
  }, [prefetchEquipmentStockForDialog]);
  const teethDiagramEquipmentBranchIds = useMemo(() => {
    const diagram = tabTeethDiagram.diagram;
    const fromVisits = diagram.visits
      .map((visit) => visit.branchId)
      .filter((id): id is string => typeof id === 'string' && id.length > 0);
    const fallback = diagram.branchOptions[0]?.id;
    const merged = new Set(fromVisits);
    if (fallback) {
      merged.add(fallback);
    }

    return Array.from(merged).sort();
  }, [tabTeethDiagram.diagram]);
  useEffect(() => {
    if (patientDetail.activeTab !== 'teeth-diagram') {
      return;
    }

    for (const branchId of teethDiagramEquipmentBranchIds) {
      prefetchEquipmentStockPickerQueries(queryClient, branchId);
    }
  }, [patientDetail.activeTab, queryClient, teethDiagramEquipmentBranchIds]);
  const isPatientInformationTab =
    patientDetail.activeTab === 'patient-information';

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
          onPrefetchEquipmentStockDialog={prefetchEquipmentStockForDialog}
        />
      </div>
      <PatientDetailDialogs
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
    </div>
  );
}
