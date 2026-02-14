import { useEffect, useId, useRef } from 'react';
import type { DialogSubmitHandler } from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';

interface UseDialogSubmitOptions {
  open: boolean;
  onSubmit?: () => void;
  isDisabled?: () => boolean;
  priority?: number;
}

let globalPriorityCounter = 0;

export function useDialogSubmit(options: UseDialogSubmitOptions) {
  const id = useId();
  const priorityRef = useRef<number | null>(null);
  const registerSubmit = useDialogsStore((state) => state.registerSubmit);
  const unregisterSubmit = useDialogsStore((state) => state.unregisterSubmit);

  useEffect(() => {
    if (!options.open || !options.onSubmit) {
      unregisterSubmit(id);
      priorityRef.current = null;

      return;
    }

    if (priorityRef.current === null) {
      priorityRef.current = options.priority ?? ++globalPriorityCounter;
    }

    const handler: DialogSubmitHandler = {
      id,
      priority: priorityRef.current,
      onSubmit: options.onSubmit,
      isDisabled: options.isDisabled
    };

    registerSubmit(handler);

    return () => {
      unregisterSubmit(id);
    };
  }, [
    id,
    options.open,
    options.onSubmit,
    options.isDisabled,
    options.priority,
    registerSubmit,
    unregisterSubmit
  ]);
}
