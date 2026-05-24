import { useEffect, useId, useRef } from 'react';
import { useDialogsStore } from '@/stores/dialogs/store';

interface DialogSubmitPropsHook {
  open: boolean;
  onSubmit?: () => void;
  isDisabled?: () => boolean;
}

let submitPriorityCounter = 0;

export function useDialogSubmit(props: DialogSubmitPropsHook) {
  const id = useId();
  const priority = useRef(++submitPriorityCounter);

  useEffect(() => {
    if (!props.open || !props.onSubmit) {
      return;
    }

    const { registerSubmit, unregisterSubmit } = useDialogsStore.getState();

    registerSubmit({
      id,
      priority: priority.current,
      onSubmit: props.onSubmit,
      isDisabled: props.isDisabled
    });

    return () => unregisterSubmit(id);
  }, [id, props.open, props.onSubmit, props.isDisabled]);
}
