import { useTranslation } from 'react-i18next';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import type { UseDeleteDentistDialogHook } from '@/hooks/pages/_app/dentists/delete-dentist-dialog';

interface DeleteDentistDialogProps {
  deleteDentistDialog: UseDeleteDentistDialogHook;
}

export function DeleteDentistDialog(props: DeleteDentistDialogProps) {
  const { t } = useTranslation();

  return (
    <DeleteConfirmationDialog
      open={props.deleteDentistDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          props.deleteDentistDialog.closeDialog();
        }
      }}
      title={t('dentists.deleteDialog.title')}
      description={t('dentists.deleteDialog.description', {
        name: props.deleteDentistDialog.dentistName
      })}
      isLoading={props.deleteDentistDialog.isDeleting}
      showCloseButton={!props.deleteDentistDialog.isDeleting}
      cancelLabel={t('dentists.deleteDialog.cancelButton')}
      confirmLabel={t('dentists.deleteDialog.confirmButton')}
      onConfirm={props.deleteDentistDialog.confirmDelete}
    />
  );
}
