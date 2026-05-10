import { useEffect, useId, useRef } from 'react';
import type { DialogSubmitHandler } from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';

interface DialogSubmitPropsHook {
  open: boolean;
  onSubmit?: () => void;
  isDisabled?: () => boolean;
  priority?: number;
}

let globalPriorityCounter = 0;

export function useDialogSubmit(props: DialogSubmitPropsHook) {
  const id = useId();
  const priorityRef = useRef<number | null>(null);
  const registerSubmit = useDialogsStore((state) => state.registerSubmit);
  const unregisterSubmit = useDialogsStore((state) => state.unregisterSubmit);

  useEffect(() => {
    if (!props.open || !props.onSubmit) {
      unregisterSubmit(id);
      priorityRef.current = null;

      return;
    }

    if (priorityRef.current === null) {
      priorityRef.current = props.priority ?? ++globalPriorityCounter;
    }

    const handler: DialogSubmitHandler = {
      id,
      priority: priorityRef.current,
      onSubmit: props.onSubmit,
      isDisabled: props.isDisabled
    };

    registerSubmit(handler);

    return () => {
      unregisterSubmit(id);
    };
  }, [
    id,
    props.open,
    props.onSubmit,
    props.isDisabled,
    props.priority,
    registerSubmit,
    unregisterSubmit
  ]);
}
