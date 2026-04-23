import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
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
      hideFooter
    >
      <div className="flex flex-col gap-4 px-6">
        <p className="text-sm text-text-secondary">
          {t('medicinesPage.deleteDialog.description')}
        </p>
      </div>
      <DialogFooter>
        <DialogCancelButton layout="grow" onClick={props.deleteDialog.close}>
          {t('medicinesPage.deleteDialog.cancel')}
        </DialogCancelButton>
        <Button
          variant="destructive"
          layout="grow"
          onClick={props.deleteDialog.confirm}
        >
          {t('medicinesPage.deleteDialog.confirm')}
        </Button>
      </DialogFooter>
    </DialogWrapper>
  );
}
