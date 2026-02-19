import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';

interface DeletePrescriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isDeleting: boolean;
}

export function DeletePrescriptionDialog(props: DeletePrescriptionDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogWrapper
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={t('patientDetail.prescriptions.deleteDialog.title')}
      description={t('patientDetail.prescriptions.deleteDialog.description')}
      icon={TrashIcon}
      isLoading={props.isDeleting}
      cancelLabel={t('patientDetail.prescriptions.deleteDialog.cancel')}
      confirmLabel={t('patientDetail.prescriptions.deleteDialog.confirm')}
      confirmVariant="destructive"
      onConfirm={props.onConfirm}
      confirmDisabled={props.isDeleting}
    />
  );
}
