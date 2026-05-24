import { useCallback, useMemo } from 'react';
import {
  type DialogPayloads,
  useDialogsStore
} from '@/stores/dialogs/store';

export function useMobileSidebarDialog() {
  const isOpen = useDialogsStore((s) => s.isOpen('mobileSidebar'));
  const closeFn = useDialogsStore((s) => s.close);
  const close = useCallback(() => closeFn('mobileSidebar'), [closeFn]);

  return { isOpen, close };
}

export function useSendSmsDialog() {
  const isOpen = useDialogsStore((s) => s.isOpen('sendSms'));
  const payload = useDialogsStore(
    (s) => s.getData('sendSms') as DialogPayloads['sendSms'] | undefined
  );
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const open = useCallback(
    (data: DialogPayloads['sendSms']) => {
      openFn('sendSms', data);
    },
    [openFn]
  );
  const close = useCallback(() => closeFn('sendSms'), [closeFn]);

  return useMemo(
    () => ({ isOpen, payload, open, close }),
    [isOpen, payload, open, close]
  );
}
