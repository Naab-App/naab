import { useEffect } from 'react';
import { getHotkeyManager } from '@tanstack/hotkeys';
import { hasBlockingConnectionIssue } from '@/hooks/core/online-status';
import { useDialogsStore } from '@/stores/dialogs/store';
import {
  getKeyboardEventTarget,
  isTextLikeKeyboardElement
} from '@/utils/common/keyboard-event-target';

function releaseEnterPressedOnKeyUp(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    useDialogsStore.getState().setEnterPressed(false);
  }
}

function releaseEnterPressed() {
  useDialogsStore.getState().setEnterPressed(false);
}

export function useDialogSubmitHotkey() {
  const hasSubmitHandlers = useDialogsStore(
    (state) => state.submitHandlers.size > 0
  );

  useEffect(() => {
    if (!hasSubmitHandlers) return;

    const hotkey = getHotkeyManager().register(
      'Enter',
      (event: KeyboardEvent) => {
        if (hasBlockingConnectionIssue() || event.isComposing || event.repeat) {
          return;
        }

        const store = useDialogsStore.getState();
        if (store.isEnterPressed) return;

        const target = getKeyboardEventTarget(event);
        if (
          isTextLikeKeyboardElement(target) &&
          !(event.ctrlKey || event.metaKey)
        ) {
          return;
        }

        if (store.triggerTopSubmit()) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      { ignoreInputs: false, preventDefault: false, stopPropagation: false }
    );

    window.addEventListener('keyup', releaseEnterPressedOnKeyUp, true);
    window.addEventListener('blur', releaseEnterPressed);

    return () => {
      hotkey.unregister();
      window.removeEventListener('keyup', releaseEnterPressedOnKeyUp, true);
      window.removeEventListener('blur', releaseEnterPressed);
    };
  }, [hasSubmitHandlers]);
}
