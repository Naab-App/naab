import { useEffect, useId, useRef } from 'react';

import {
  type DialogSubmitHandler,
  useDialogSubmitStore
} from '@/stores/dialog-submit';

type UseDialogSubmitOptions = {
  open: boolean;
  onSubmit?: () => void;
  isDisabled?: () => boolean;
  priority?: number;
};

let globalPriorityCounter = 0;

export function useDialogSubmit(options: UseDialogSubmitOptions) {
  const id = useId();
  const priorityRef = useRef<number | null>(null);
  const register = useDialogSubmitStore((state) => state.register);
  const unregister = useDialogSubmitStore((state) => state.unregister);

  useEffect(() => {
    if (!options.open || !options.onSubmit) {
      unregister(id);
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

    register(handler);

    return () => {
      unregister(id);
    };
  }, [
    id,
    options.open,
    options.onSubmit,
    options.isDisabled,
    options.priority,
    register,
    unregister
  ]);
}
