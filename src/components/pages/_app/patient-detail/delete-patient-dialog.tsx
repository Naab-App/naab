import { useTranslation } from 'react-i18next';

import { DeleteConfirmationDialog } from '@/components/common';

interface DeletePatientDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  patientName: string;
  isDeleting?: boolean;
}

export function DeletePatientDialog(props: DeletePatientDialogProps) {
  const { t } = useTranslation();
  const isDeleting = props.isDeleting ?? false;
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isDeleting) {
      props.onClose();
    }
  };
  const handleConfirm = () => {
    if (isDeleting) {
      return;
    }
    props.onConfirm();
  };
  return (
    <DeleteConfirmationDialog
      open={props.isOpen}
      onOpenChange={handleOpenChange}
      title={t('patientDetail.deleteDialog.title')}
      description={t('patientDetail.deleteDialog.description', {
        name: props.patientName
      })}
      isLoading={isDeleting}
      showCloseButton={!isDeleting}
      cancelLabel={t('patientDetail.deleteDialog.cancelButton')}
      confirmLabel={t('patientDetail.deleteDialog.confirmButton')}
      onConfirm={handleConfirm}
    />
  );
}
