import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { useBulkDeleteDialogStore } from '@/stores/bulk-delete-dialog';

export function BulkDeleteDialog() {
  const { t } = useTranslation();
  const store = useBulkDeleteDialogStore();

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      store.close();
    }
  };

  const handleConfirm = () => {
    if (store.onConfirm) {
      store.onConfirm();
    }
    store.close();
  };

  return (
    <DialogWrapper
      open={store.isOpen}
      onOpenChange={handleOpenChange}
      title={t('common.bulkDeleteDialog.title' as never)}
      description={t('common.bulkDeleteDialog.description' as never, {
        count: store.itemCount,
        itemName: store.itemName
      })}
      icon={TrashIcon}
      cancelLabel={t('common.bulkDeleteDialog.cancel' as never)}
      confirmLabel={t('common.bulkDeleteDialog.confirm' as never)}
      confirmVariant="destructive"
      onConfirm={handleConfirm}
    >
      {null}
    </DialogWrapper>
  );
}
