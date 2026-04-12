import { useEffect } from 'react';
import { getHotkeyManager } from '@tanstack/hotkeys';
import { useConnectionStore } from '@/stores/connection';
import { useDialogsStore } from '@/stores/dialogs/store';

function getEventTarget(event: KeyboardEvent): HTMLElement | null {
  if (event.target instanceof HTMLElement) {
    return event.target;
  }

  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
}

function isTextLikeElement(element: HTMLElement | null) {
  if (!element) {
    return false;
  }

  if (element.tagName === 'TEXTAREA') {
    return true;
  }

  return Boolean(
    element.isContentEditable ||
    element.closest?.('[contenteditable="true"], [role="textbox"]')
  );
}

export function useDialogSubmitHotkey() {
  const hasSubmitHandlers = useDialogsStore(
    (state) => state.submitHandlers.size > 0
  );

  useEffect(() => {
    if (!hasSubmitHandlers) {
      return;
    }

    const hotkey = getHotkeyManager().register(
      'Enter',
      (event: KeyboardEvent) => {
        if (
          useConnectionStore.getState().issue ||
          event.isComposing ||
          event.repeat
        ) {
          return;
        }

        const target = getEventTarget(event);
        const textLike = isTextLikeElement(target);
        const modifierChord = event.ctrlKey || event.metaKey;
        if (textLike && !modifierChord) {
          return;
        }

        const dialogsStore = useDialogsStore.getState();
        const topHandler = dialogsStore.getTopSubmitHandler();
        if (!topHandler || topHandler.isDisabled?.()) {
          return;
        }

        const didSubmit = dialogsStore.triggerTopSubmit();
        if (didSubmit) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      {
        ignoreInputs: false,
        preventDefault: false,
        stopPropagation: false
      }
    );

    return () => {
      hotkey.unregister();
    };
  }, [hasSubmitHandlers]);
}
