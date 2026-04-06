import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import type { PrescriptionTemplatesHook } from '@/hooks/pages/_app/prescriptions';

interface DeletePrescriptionTemplateDialogProps {
  deleteDialog: PrescriptionTemplatesHook['deleteDialog'];
}

export function DeletePrescriptionTemplateDialog(
  props: DeletePrescriptionTemplateDialogProps
) {
  const { t } = useTranslation();

  return (
    <DialogWrapper
      open={props.deleteDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) props.deleteDialog.close();
      }}
      title={t('prescriptionsPage.deleteDialog.title')}
      icon={TrashIcon}
      onConfirm={props.deleteDialog.confirm}
      hideFooter
    >
      <div className="flex flex-col gap-4 px-6">
        <p className="text-sm text-text-secondary">
          {t('prescriptionsPage.deleteDialog.description')}
        </p>
      </div>
      <DialogFooter>
        <DialogCancelButton
          layout="dialogAction"
          onClick={props.deleteDialog.close}
        >
          {t('prescriptionsPage.deleteDialog.cancel')}
        </DialogCancelButton>
        <Button
          variant="destructive"
          layout="dialogAction"
          onClick={props.deleteDialog.confirm}
        >
          {t('prescriptionsPage.deleteDialog.confirm')}
        </Button>
      </DialogFooter>
    </DialogWrapper>
  );
}
