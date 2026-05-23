import { useEffect } from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { hasBlockingConnectionIssue } from '@/hooks/core/online-status';
import { useDialogsStore } from '@/stores/dialogs/store';

const DIALOG_SUBMIT_HOTKEY_OPTIONS = {
  ignoreInputs: false,
  preventDefault: false,
  stopPropagation: false
} as const;

export function useDialogSubmitHotkey() {
  const hasSubmitHandlers = useDialogsStore(
    (state) => state.submitHandlers.size > 0
  );

  useHotkey(
    'Enter',
    (event: KeyboardEvent) => {
      if (hasBlockingConnectionIssue() || event.isComposing || event.repeat) {
        return;
      }

      const store = useDialogsStore.getState();
      if (store.isEnterPressed) return;

      const target =
        event.target instanceof HTMLElement
          ? event.target
          : document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          target.closest('[contenteditable="true"], [role="textbox"]')) &&
        !(event.ctrlKey || event.metaKey)
      ) {
        return;
      }

      if (store.triggerTopSubmit()) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    { ...DIALOG_SUBMIT_HOTKEY_OPTIONS, enabled: hasSubmitHandlers }
  );

  useEffect(() => {
    if (!hasSubmitHandlers) return;

    const clearEnterPressed = () => {
      useDialogsStore.getState().setEnterPressed(false);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Enter') clearEnterPressed();
    };

    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', clearEnterPressed);

    return () => {
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', clearEnterPressed);
    };
  }, [hasSubmitHandlers]);
}
