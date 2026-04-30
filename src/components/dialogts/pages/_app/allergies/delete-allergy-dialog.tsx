import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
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
      cancelLabel={t('allergies.deleteAllergyDialog.cancelButton')}
      confirmLabel={t('allergies.deleteAllergyDialog.confirmButton')}
      confirmVariant="destructive"
      confirmDisabled={dialog.isDeleting}
    >
      <div className="flex flex-col gap-4 px-6">
        <p className="text-sm text-text-secondary">
          {t('allergies.deleteAllergyDialog.description', {
            name: dialog.allergy?.name ?? ''
          })}
        </p>
      </div>
    </DialogWrapper>
  );
}
