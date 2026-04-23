import { useTranslation } from 'react-i18next';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface DeletePatientDialogProps {
  patientHeader: PatientHeaderHook;
}

export function DeletePatientDialog(props: DeletePatientDialogProps) {
  const { t } = useTranslation();
  const { patientHeader } = props;
  const isDeleting = patientHeader.patientDetail.isDeletingPatient;
  const patientName = patientHeader.patient?.name ?? '';

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isDeleting) {
      patientHeader.closeDeletePatientDialog();
    }
  };

  const handleConfirm = () => {
    if (isDeleting) {
      return;
    }
    patientHeader.patientDetail.deletePatient();
  };

  return (
    <DeleteConfirmationDialog
      open={patientHeader.isDeletePatientOpen}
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
