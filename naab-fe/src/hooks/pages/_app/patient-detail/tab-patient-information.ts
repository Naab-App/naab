import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TabPatientInformationItem } from '@/@types/pages/_app/patient-detail/tab-patient-information/patient-information-item';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useAttachmentsSection } from '@/hooks/pages/_app/patient-detail/attachments-section';
import type { PatientAttachmentDropLayerHook } from '@/hooks/pages/_app/patient-detail/patient-attachment-drop-layer';
import { usePatientAttachments } from '@/hooks/pages/_app/patient-detail/patient-attachments';
import {
  type RefundBalanceDialogHook,
  useRefundBalanceDialog
} from '@/hooks/pages/_app/patient-detail/refund-balance-dialog';
import { buildPatientInformationSections } from '@/hooks/pages/_app/patient-detail/tab-patient-information/build-sections';

export type { TabPatientInformationItem };

interface TabPatientInformationOptions {
  patientDetail: PatientDetailHook;
  refundBalanceDialog: RefundBalanceDialogHook;
}

function useTabPatientInformation(options: TabPatientInformationOptions) {
  const { t, i18n } = useTranslation();

  return useMemo(
    () =>
      buildPatientInformationSections({
        patient: options.patientDetail.patient,
        t,
        locale: i18n.language,
        canRefundBalance: options.refundBalanceDialog.canRefund,
        openRefundBalanceDialog: options.refundBalanceDialog.openDialog
      }),
    [
      i18n.language,
      options.patientDetail.patient,
      options.refundBalanceDialog.canRefund,
      options.refundBalanceDialog.openDialog,
      t
    ]
  );
}

interface TabPatientInformationPageOptions {
  patientDetail: PatientDetailHook;
  attachmentDropLayer: PatientAttachmentDropLayerHook;
}

export function useTabPatientInformationPage(
  options: TabPatientInformationPageOptions
) {
  const refundBalanceDialog = useRefundBalanceDialog({
    patientId: options.patientDetail.patientId,
    availableBalance: options.patientDetail.patient?.availableBalance ?? 0
  });
  const tabPatientInformation = useTabPatientInformation({
    patientDetail: options.patientDetail,
    refundBalanceDialog
  });
  const patientAttachments = usePatientAttachments({
    patientDetail: options.patientDetail,
    enabled: options.attachmentDropLayer.canViewAttachments
  });
  const attachmentsSection = useAttachmentsSection({
    patientAttachments,
    patientId: options.patientDetail.patientId,
    isStorageFull: options.attachmentDropLayer.isStorageFull
  });

  return useMemo(
    () => ({
      ...tabPatientInformation,
      refundBalanceDialog,
      isUploadDialogOpen: options.patientDetail.isUploadDialogOpen,
      canViewAttachments: options.attachmentDropLayer.canViewAttachments,
      canUploadAttachments: options.attachmentDropLayer.canUploadAttachments,
      isStorageFull: options.attachmentDropLayer.isStorageFull,
      patientAttachments,
      attachmentsSection,
      openUploadDialog: options.attachmentDropLayer.openUploadDialog
    }),
    [
      attachmentsSection,
      options.attachmentDropLayer.canUploadAttachments,
      options.attachmentDropLayer.canViewAttachments,
      options.attachmentDropLayer.isStorageFull,
      options.attachmentDropLayer.openUploadDialog,
      options.patientDetail.isUploadDialogOpen,
      patientAttachments,
      refundBalanceDialog,
      tabPatientInformation
    ]
  );
}

export type TabPatientInformationPageHook = ReturnType<
  typeof useTabPatientInformationPage
>;
