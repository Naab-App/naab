import type { CalendarEvent } from '@/@types/common/big-calendar';
import { useTranslation } from 'react-i18next';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';

export interface DeleteVisitDialogState {
  isOpen: boolean;
  isDeleting: boolean;
  events: CalendarEvent[];
  closeDialog: () => void;
  confirmDelete: () => void;
}

interface DeleteVisitDialogProps {
  dialog: DeleteVisitDialogState;
}

export function DeleteVisitDialog(props: DeleteVisitDialogProps) {
  const { t } = useTranslation();
  const dialog = props.dialog;
  const visitsCount = dialog.events.length;
  const isBulkDelete = visitsCount > 1;
  const patientName =
    dialog.events[0]?.patientName?.trim() || t('bigCalendar.unknownPatient');

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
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
          : t('bigCalendar.deleteVisitDialog.description', {
              name: patientName
            })
      }
      isLoading={dialog.isDeleting}
      showCloseButton={!dialog.isDeleting}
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
