import { useCallback, useMemo } from 'react';
import {
  type DialogId,
  type DialogPayloads,
  useDialogsStore
} from '@/stores/dialogs/store';

export {
  openCreateVisitDialog,
  openCreateVisitWithValidation,
  validateOpenedCreateVisitDialog
} from '@/stores/dialogs/create-visit-dialog-open';
export type { CreateVisitDialogOpenOptions } from '@/stores/dialogs/store';

function useDialogControls(id: DialogId) {
  const isOpen = useDialogsStore((s) => s.isOpen(id));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const toggleFn = useDialogsStore((s) => s.toggle);

  const open = useCallback(() => openFn(id), [openFn, id]);
  const close = useCallback(() => closeFn(id), [closeFn, id]);
  const toggle = useCallback(() => toggleFn(id), [toggleFn, id]);

  return useMemo(
    () => ({ isOpen, open, close, toggle }),
    [isOpen, open, close, toggle]
  );
}

function usePayloadDialog<T extends DialogId>(id: T) {
  const isOpen = useDialogsStore((s) => s.isOpen(id));
  const payload = useDialogsStore(
    (s) => s.getData(id) as DialogPayloads[T] | undefined
  );
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const open = useCallback(
    (data: DialogPayloads[T]) => {
      openFn(id, data);
    },
    [openFn, id]
  );
  const close = useCallback(() => closeFn(id), [closeFn, id]);

  return useMemo(
    () => ({ isOpen, payload, open, close }),
    [isOpen, payload, open, close]
  );
}

export const useMobileSidebarDialog = () => useDialogControls('mobileSidebar');

export const useSendSmsDialog = () => usePayloadDialog('sendSms');
