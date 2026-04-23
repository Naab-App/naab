import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import type { AllergiesHook } from '@/hooks/pages/_app/allergies';

interface DeleteAllergyDialogProps {
  deleteDialog: AllergiesHook['deleteDialog'];
}

export function DeleteAllergyDialog(props: DeleteAllergyDialogProps) {
  const { t } = useTranslation();
  const dialog = props.deleteDialog;

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          dialog.close();
        }
      }}
      title={t('allergies.deleteAllergyDialog.title')}
      icon={TrashIcon}
      isLoading={dialog.isDeleting}
      onConfirm={dialog.confirm}
      hideFooter
    >
      <div className="flex flex-col gap-4 px-6">
        <p className="text-sm text-text-secondary">
          {t('allergies.deleteAllergyDialog.description', {
            name: dialog.allergy?.name ?? ''
          })}
        </p>
      </div>
      <DialogFooter>
        <DialogCancelButton layout="grow" disabled={dialog.isDeleting}>
          {t('allergies.deleteAllergyDialog.cancelButton')}
        </DialogCancelButton>
        <Button
          variant="destructive"
          layout="grow"
          disabled={dialog.isDeleting}
          onClick={dialog.confirm}
        >
          {t('allergies.deleteAllergyDialog.confirmButton')}
        </Button>
      </DialogFooter>
    </DialogWrapper>
  );
}
