import { useTranslation } from 'react-i18next';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

type DeletePatientDialogProps =
  | {
      patientHeader: PatientHeaderHook;
    }
  | {
      isOpen: boolean;
      onClose: () => void;
      onConfirm: () => void;
      patientName: string;
      isDeleting?: boolean;
    };

export function DeletePatientDialog(props: DeletePatientDialogProps) {
  const { t } = useTranslation();
  const isPatientHeaderMode = 'patientHeader' in props;
  const isDeleting = isPatientHeaderMode
    ? props.patientHeader.patientDetail.isDeletingPatient
    : (props.isDeleting ?? false);
  const patientName = isPatientHeaderMode
    ? (props.patientHeader.patient?.name ?? '')
    : props.patientName;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isDeleting) {
      if (isPatientHeaderMode) {
        props.patientHeader.closeDeletePatientDialog();
      } else {
        props.onClose();
      }
    }
  };

  const handleConfirm = () => {
    if (isDeleting) {
      return;
    }
    if (isPatientHeaderMode) {
      props.patientHeader.patientDetail.deletePatient();

      return;
    }
    props.onConfirm();
  };

  return (
    <DeleteConfirmationDialog
      open={
        isPatientHeaderMode
          ? props.patientHeader.isDeletePatientOpen
          : props.isOpen
      }
      onOpenChange={handleOpenChange}
      title={t('patientDetail.deleteDialog.title')}
      description={t('patientDetail.deleteDialog.description', {
        name: patientName
      })}
      isLoading={isDeleting}
      showCloseButton={!isDeleting}
      cancelLabel={t('patientDetail.deleteDialog.cancelButton')}
      confirmLabel={t('patientDetail.deleteDialog.confirmButton')}
      onConfirm={handleConfirm}
    />
  );
}
