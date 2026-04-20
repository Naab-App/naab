import { AnimatePresence, motion } from 'motion/react';
import { UploadAttachmentsDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/upload-attachments-dialog';
import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-table/patient-dialog';
import { PatientHeader } from '@/components/pages/_app/patient-detail/patient-header/patient-header';
import { PatientTabs } from '@/components/pages/_app/patient-detail/patient-tabs';
import { GlobalDropOverlay } from '@/components/pages/_app/patient-detail/tab-patient-information/global-drop-overlay';
import { usePatientDetail } from '@/hooks/pages/_app/patient-detail';
import { usePatientAttachmentDropLayer } from '@/hooks/pages/_app/patient-detail/patient-attachment-drop-layer';

export function PatientDetailPage() {
  const patientDetail = usePatientDetail({});
  const attachmentDropLayer = usePatientAttachmentDropLayer(patientDetail);
  const isPatientInformationTab =
    patientDetail.activeTab === 'patient-information';
  if (!patientDetail.isPatientReady) {
    return (
      <div className="flex h-full items-center justify-center">
        {' '}
        <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />{' '}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full">
      {' '}
      {attachmentDropLayer.canViewAttachments && (
        <>
          {' '}
          <GlobalDropOverlay
            globalDropOverlay={attachmentDropLayer.globalDropOverlay}
          />{' '}
          <UploadAttachmentsDialog
            uploadAttachmentsDialogUi={
              attachmentDropLayer.uploadAttachmentsDialogUi
            }
          />{' '}
        </>
      )}{' '}
      <PatientDialog patientDialog={patientDetail.editPatientDialog} />{' '}
      <AnimatePresence initial={false}>
        {' '}
        {isPatientInformationTab && (
          <motion.div
            key="patient-header"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            style={{ overflow: 'hidden' }}
          >
            {' '}
            <PatientHeader patientDetail={patientDetail} />{' '}
          </motion.div>
        )}{' '}
      </AnimatePresence>{' '}
      <div className="flex-1 min-h-0">
        {' '}
        <PatientTabs
          patientDetail={patientDetail}
          attachmentDropLayer={attachmentDropLayer}
        />{' '}
      </div>{' '}
    </div>
  );
}
