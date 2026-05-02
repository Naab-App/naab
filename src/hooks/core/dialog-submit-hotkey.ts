import { useEffect } from 'react';
import { getHotkeyManager } from '@tanstack/hotkeys';
import { hasBlockingConnectionIssue } from '@/hooks/core/online-status';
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

  return !!(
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
        if (hasBlockingConnectionIssue() || event.isComposing || event.repeat) {
          return;
        }

        const dialogsStore = useDialogsStore.getState();
        if (dialogsStore.isEnterPressed) {
          return;
        }

        const target = getEventTarget(event);
        const textLike = isTextLikeElement(target);
        const modifierChord = event.ctrlKey || event.metaKey;
        if (textLike && !modifierChord) {
          return;
        }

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
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        useDialogsStore.getState().setEnterPressed(false);
      }
    };
    const releaseEnterGuard = () => {
      useDialogsStore.getState().setEnterPressed(false);
    };

    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', releaseEnterGuard);

    return () => {
      hotkey.unregister();
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', releaseEnterGuard);
    };
  }, [hasSubmitHandlers]);
}
