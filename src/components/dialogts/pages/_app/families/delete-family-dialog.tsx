import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import type { FamiliesHook } from '@/hooks/pages/_app/families';

interface DeleteFamilyDialogProps {
  deleteDialog: FamiliesHook['deleteDialog'];
}

export function DeleteFamilyDialog(props: DeleteFamilyDialogProps) {
  const { t } = useTranslation();
  const dialog = props.deleteDialog;

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.close}
      title={t('families.dialog.deleteTitle')}
      icon={TrashIcon}
      isLoading={dialog.isDeleting}
      hideFooter
    >
      <div className="px-6">
        <p className="text-sm text-text-secondary">
          {t('families.dialog.deleteConfirm')}
        </p>
      </div>
      <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
        <DialogCancelButton layout="dialogAction" disabled={dialog.isDeleting}>
          {t('common.cancel')}
        </DialogCancelButton>
        <Button
          variant="destructive"
          layout="dialogAction"
          disabled={dialog.isDeleting}
          onClick={dialog.confirm}
        >
          {t('common.delete')}
        </Button>
      </DialogFooter>
    </DialogWrapper>
  );
}
