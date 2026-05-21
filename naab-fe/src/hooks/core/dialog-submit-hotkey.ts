import { useEffect } from 'react';
import { getHotkeyManager } from '@tanstack/hotkeys';
import { hasBlockingConnectionIssue } from '@/hooks/core/online-status';
import { useDialogsStore } from '@/stores/dialogs/store';

function getEventTarget(event: KeyboardEvent): HTMLElement | null {
  return event.target instanceof HTMLElement
    ? event.target
    : document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
}

function isTextLikeElement(element: HTMLElement | null) {
  return (
    !!element &&
    (element.tagName === 'TEXTAREA' ||
      element.isContentEditable ||
      !!element.closest?.('[contenteditable="true"], [role="textbox"]'))
  );
}

export function useDialogSubmitHotkey() {
  const hasSubmitHandlers = useDialogsStore(
    (state) => state.submitHandlers.size > 0
  );

  useEffect(() => {
    if (!hasSubmitHandlers) return;

    const clearEnterPressed = () => {
      useDialogsStore.getState().setEnterPressed(false);
    };

    const hotkey = getHotkeyManager().register(
      'Enter',
      (event: KeyboardEvent) => {
        if (hasBlockingConnectionIssue() || event.isComposing || event.repeat) {
          return;
        }

        const store = useDialogsStore.getState();
        if (store.isEnterPressed) return;

        if (
          isTextLikeElement(getEventTarget(event)) &&
          !(event.ctrlKey || event.metaKey)
        ) {
          return;
        }

        const topHandler = store.getTopSubmitHandler();
        if (!topHandler || topHandler.isDisabled?.()) return;

        if (store.triggerTopSubmit()) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      { ignoreInputs: false, preventDefault: false, stopPropagation: false }
    );

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Enter') clearEnterPressed();
    };

    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', clearEnterPressed);

    return () => {
      hotkey.unregister();
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', clearEnterPressed);
    };
  }, [hasSubmitHandlers]);
}
