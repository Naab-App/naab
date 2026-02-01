import { WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';

export function SignOutConfirmationDialog() {
  const { t } = useTranslation();
  const isOpen = useUnsavedChangesStore((state) => state.isConfirmDialogOpen);
  const confirmDiscard = useUnsavedChangesStore((state) => state.confirmDiscard);
  const cancelDiscard = useUnsavedChangesStore((state) => state.cancelDiscard);

  return (
    <DialogWrapper
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          cancelDiscard();
        }
      }}
      title={t('common.unsavedChanges.title')}
      description={t('common.unsavedChanges.signOutDescription')}
      icon={WarningCircleIcon}
      cancelLabel={t('common.unsavedChanges.stayButton')}
      confirmLabel={t('common.unsavedChanges.discardAndSignOut')}
      confirmVariant="destructive"
      onConfirm={confirmDiscard}
    >
      {null}
    </DialogWrapper>
  );
}
