import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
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
      cancelLabel={t('prescriptionsPage.deleteDialog.cancel')}
      confirmLabel={t('prescriptionsPage.deleteDialog.confirm')}
      confirmVariant="destructive"
    >
      <div className="flex flex-col gap-4 px-6">
        <p className="text-sm text-text-secondary">
          {t('prescriptionsPage.deleteDialog.description')}
        </p>
      </div>
    </DialogWrapper>
  );
}
