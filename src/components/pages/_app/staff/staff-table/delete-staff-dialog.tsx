import { WarningIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
import type { UseDeleteStaffDialogHook } from '@/hooks/pages/_app/staff/delete-staff-dialog';

interface DeleteStaffDialogProps {
  deleteStaffDialog: UseDeleteStaffDialogHook;
}

export function DeleteStaffDialog(props: DeleteStaffDialogProps) {
  const { t } = useTranslation();
  const staff = props.deleteStaffDialog.selectedStaff;
  const staffName = staff?.name ?? '';
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      props.deleteStaffDialog.closeDialog();
    }
  };
  return (
    <DialogWrapper
      open={props.deleteStaffDialog.isOpen}
      onOpenChange={handleOpenChange}
      title={t('staff.editStaffDialog.removeConfirmTitle')}
      description={t('staff.editStaffDialog.removeConfirmDescription', {
        name: staffName
      })}
      icon={WarningIcon}
      isLoading={props.deleteStaffDialog.isDeleting}
      showCloseButton={!props.deleteStaffDialog.isDeleting}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('staff.editStaffDialog.removeButton')}
      confirmVariant="destructive"
      onConfirm={props.deleteStaffDialog.confirmDelete}
    >
      <div className="px-6 -mt-3">
        <p className="text-sm text-text-secondary">
          {t('staff.editStaffDialog.removeWarning')}
        </p>
      </div>
    </DialogWrapper>
  );
}
