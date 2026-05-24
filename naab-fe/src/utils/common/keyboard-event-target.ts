const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file'
]);

export function getKeyboardEventTarget(
  event: KeyboardEvent
): HTMLElement | null {
  if (event.target instanceof HTMLElement) {
    return event.target;
  }

  const active = document.activeElement;

  return active instanceof HTMLElement ? active : null;
}

export function isTextLikeKeyboardElement(
  element: HTMLElement | null
): boolean {
  if (!element) {
    return false;
  }

  if (element.tagName === 'TEXTAREA') {
    return true;
  }

  if (element instanceof HTMLInputElement) {
    return !NON_TEXT_INPUT_TYPES.has(element.type);
  }

  return (
    element.isContentEditable ||
    element.closest('[contenteditable="true"], [role="textbox"]') !== null
  );
}
