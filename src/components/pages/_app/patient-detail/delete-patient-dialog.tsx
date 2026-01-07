import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';

interface DeletePatientDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  patientName: string;
  isDeleting?: boolean;
}

interface DeletePatientDialogComponentProps {
  props: DeletePatientDialogProps;
}

export function DeletePatientDialog(props: DeletePatientDialogComponentProps) {
  const dialogProps = props.props;
  const { t } = useTranslation();
  const isDeleting = dialogProps.isDeleting ?? false;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isDeleting) {
      dialogProps.onClose();
    }
  };

  const handleConfirm = () => {
    if (isDeleting) {
      return;
    }
    dialogProps.onConfirm();
  };

  return (
    <DialogWrapper
      open={dialogProps.isOpen}
      onOpenChange={handleOpenChange}
      title={t('patientDetail.deleteDialog.title')}
      description={t('patientDetail.deleteDialog.description', {
        name: dialogProps.patientName
      })}
      icon={TrashIcon}
      isLoading={isDeleting}
      showCloseButton={!isDeleting}
      cancelLabel={t('patientDetail.deleteDialog.cancelButton')}
      confirmLabel={t('patientDetail.deleteDialog.confirmButton')}
      onConfirm={handleConfirm}
    >
      {null}
    </DialogWrapper>
  );
}
