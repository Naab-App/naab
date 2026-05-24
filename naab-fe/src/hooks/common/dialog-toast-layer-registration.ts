import { useLayoutEffect } from 'react';
import { useDialogsStore } from '@/stores/dialogs/store';

export function useDialogToastLayerRegistration(
  isOpen: boolean,
  dialogId: string,
  closeDialog: () => void
) {
  useLayoutEffect(() => {
    if (!isOpen) return;
    const { registerDialog, unregisterDialog } = useDialogsStore.getState();
    registerDialog(dialogId, closeDialog);
    return () => unregisterDialog(dialogId);
  }, [isOpen, dialogId, closeDialog]);
}
