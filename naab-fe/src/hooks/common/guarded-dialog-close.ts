import { useCallback } from 'react';

export function useGuardedDialogClose(
  closeDialog: () => void,
  isBlocked: boolean
) {
  return useCallback(() => {
    if (isBlocked) {
      return;
    }
    closeDialog();
  }, [closeDialog, isBlocked]);
}
