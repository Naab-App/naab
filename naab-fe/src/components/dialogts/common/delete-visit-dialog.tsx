import type { DeleteVisitDialogState } from '@/@types/common/dialogts/delete-visit-dialog/delete-visit-dialog';
import { useTranslation } from 'react-i18next';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog';

export type { DeleteVisitDialogState } from '@/@types/common/dialogts/delete-visit-dialog/delete-visit-dialog';

interface DeleteVisitDialogProps {
  dialog: DeleteVisitDialogState;
}

export function DeleteVisitDialog(props: DeleteVisitDialogProps) {
  const { t } = useTranslation();
  const dialog = props.dialog;
  const visitsCount = dialog.events.length;
  const isBulkDelete = visitsCount > 1;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !dialog.isConfirming) {
      dialog.closeDialog();
    }
  };

  return (
    <DeleteConfirmationDialog
      open={dialog.isOpen}
      onOpenChange={handleOpenChange}
      title={
        isBulkDelete
          ? t('bigCalendar.deleteVisitDialog.titleMultiple', {
              count: visitsCount
            })
          : t('bigCalendar.deleteVisitDialog.title')
      }
      description={
        isBulkDelete
          ? t('bigCalendar.deleteVisitDialog.descriptionMultiple', {
              count: visitsCount
            })
          : t('bigCalendar.deleteVisitDialog.description')
      }
      isLoading={dialog.isConfirming}
      showCloseButton
      cancelLabel={t('common.cancel')}
      confirmLabel={
        isBulkDelete
          ? t('bigCalendar.deleteVisitDialog.confirmButtonMultiple')
          : t('bigCalendar.deleteVisitDialog.confirmButton')
      }
      onConfirm={dialog.confirmDelete}
    />
  );
}
