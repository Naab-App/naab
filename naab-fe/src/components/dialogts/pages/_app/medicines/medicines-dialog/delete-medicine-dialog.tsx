import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import type { MedicinesHook } from '@/hooks/pages/_app/medicines';

interface DeleteMedicineDialogProps {
  deleteDialog: MedicinesHook['deleteDialog'];
}

export function DeleteMedicineDialog(props: DeleteMedicineDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogWrapper
      open={props.deleteDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) props.deleteDialog.close();
      }}
      title={t('medicinesPage.deleteDialog.title')}
      icon={TrashIcon}
      onConfirm={props.deleteDialog.confirm}
      cancelLabel={t('medicinesPage.deleteDialog.cancel')}
      confirmLabel={t('medicinesPage.deleteDialog.confirm')}
      confirmVariant="destructive"
    >
      <div className="flex flex-col gap-4 px-6">
        <p className="text-sm text-text-secondary">
          {t('medicinesPage.deleteDialog.description')}
        </p>
      </div>
    </DialogWrapper>
  );
}
