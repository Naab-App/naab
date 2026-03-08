import { useHotkey } from '@tanstack/react-hotkeys';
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
  const hasConnectionIssue = useConnectionStore((state) =>
    Boolean(state.issue)
  );

  useHotkey(
    'Enter',
    (event: KeyboardEvent) => {
      if (hasConnectionIssue || event.isComposing) {
        return;
      }

      const target = getEventTarget(event);
      if (isTextLikeElement(target)) {
        return;
      }

      const dialogsStore = useDialogsStore.getState();
      const topHandler = dialogsStore.getTopSubmitHandler();
      if (!topHandler || topHandler.isDisabled?.()) {
        return;
      }

      dialogsStore.setEnterPressed(true);
      event.preventDefault();
      event.stopPropagation();
    },
    {
      ignoreInputs: false,
      preventDefault: false,
      stopPropagation: false
    }
  );

  useHotkey(
    'Enter',
    () => {
      const dialogsStore = useDialogsStore.getState();
      const wasPressed = dialogsStore.isEnterPressed;
      dialogsStore.setEnterPressed(false);

      if (wasPressed) {
        dialogsStore.triggerTopSubmit();
      }
    },
    {
      eventType: 'keyup',
      ignoreInputs: false,
      preventDefault: false,
      stopPropagation: false
    }
  );
}
