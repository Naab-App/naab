import { WarningIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import type { UseDeleteStaffDialogHook } from '@/hooks/pages/_app/staff/delete-staff-dialog';

interface DeleteStaffDialogProps {
  deleteStaffDialog: UseDeleteStaffDialogHook;
}

export function DeleteStaffDialog(props: DeleteStaffDialogProps) {
  const { t } = useTranslation();
  const staff = props.deleteStaffDialog.selectedStaff;
  const isPending = staff?.status === 'pending';
  const staffName = staff?.name ?? '';
  const staffEmail = staff?.email ?? '';
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      props.deleteStaffDialog.closeDialog();
    }
  };

  const title = isPending
    ? t('staff.deleteStaffDialog.cancelInviteTitle')
    : t('staff.editStaffDialog.removeConfirmTitle');

  const description = isPending
    ? t('staff.deleteStaffDialog.cancelInviteDescription', {
        email: staffEmail
      })
    : t('staff.editStaffDialog.removeConfirmDescription', {
        name: staffName
      });

  const warning = isPending
    ? t('staff.deleteStaffDialog.cancelInviteWarning')
    : t('staff.editStaffDialog.removeWarning');

  const confirmLabel = isPending
    ? t('staff.deleteStaffDialog.cancelInviteButton')
    : t('staff.editStaffDialog.removeButton');

  return (
    <DeleteConfirmationDialog
      open={props.deleteStaffDialog.isOpen}
      onOpenChange={handleOpenChange}
      title={title}
      description={description}
      icon={WarningIcon}
      cancelLabel={t('common.cancel')}
      confirmLabel={confirmLabel}
      onConfirm={props.deleteStaffDialog.confirmDelete}
    >
      <div className="px-6 -mt-3">
        <p className="text-sm text-text-secondary">{warning}</p>
      </div>
    </DeleteConfirmationDialog>
  );
}
