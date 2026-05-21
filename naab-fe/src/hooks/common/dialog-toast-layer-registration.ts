import { useLayoutEffect } from 'react';
import { useDialogsStore } from '@/stores/dialogs/store';

export function useDialogToastLayerRegistration(
  isOpen: boolean,
  dialogId: string,
  closeDialog: () => void
) {
  useLayoutEffect(() => {
    const { registerDialog, unregisterDialog } = useDialogsStore.getState();
    if (isOpen) registerDialog(dialogId, closeDialog);
    else unregisterDialog(dialogId);

    return () => unregisterDialog(dialogId);
  }, [isOpen, dialogId, closeDialog]);
}
