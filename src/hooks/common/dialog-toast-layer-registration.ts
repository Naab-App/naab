import { useLayoutEffect } from 'react';
import { useDialogsStore } from '@/stores/dialogs/store';

export function useDialogToastLayerRegistration(
  isOpen: boolean,
  dialogId: string,
  closeDialog: () => void
) {
  if (isOpen) {
    useDialogsStore.getState().registerDialog(dialogId, closeDialog);
  }

  useLayoutEffect(() => {
    if (!isOpen) {
      useDialogsStore.getState().unregisterDialog(dialogId);
    }

    return () => {
      useDialogsStore.getState().unregisterDialog(dialogId);
    };
  }, [isOpen, dialogId]);
}
