import { WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';

interface UnsavedChangesDialogProps {
  isOpen: boolean;
  onStay: () => void;
  onLeave: () => void;
}

export function UnsavedChangesDialog(props: UnsavedChangesDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          props.onStay();
        }
      }}
      title={t('common.unsavedChanges.title')}
      description={t('common.unsavedChanges.description')}
      icon={WarningCircleIcon}
      cancelLabel={t('common.unsavedChanges.stayButton')}
      confirmLabel={t('common.unsavedChanges.leaveButton')}
      confirmVariant="destructive"
      onConfirm={props.onLeave}
    >
      {null}
    </DialogWrapper>
  );
}
