const TEXT_INPUT_TYPES = new Set([
  'text',
  'search',
  'url',
  'tel',
  'email',
  'password'
]);

function setCaretToLogicalEnd(element: HTMLTextAreaElement | HTMLInputElement) {
  const length = element.value.length;

  try {
    element.setSelectionRange(length, length, 'none');
  } catch {
    try {
      element.setSelectionRange(length, length);
    } catch {
      //
    }
  }
}

/**
 * Places the caret after the last character. Call after programmatic `focus()`.
 * Without this, many browsers default to index 0 — under RTL that looks like the
 * wrong end of existing notes/text.
 */
export function selectEndOfInputValue(element: HTMLElement) {
  if (element instanceof HTMLInputElement) {
    if (!TEXT_INPUT_TYPES.has(element.type)) {
      return;
    }

    if (element.hasAttribute('data-autofocus-select-all')) {
      try {
        element.select();
      } catch {
        //
      }

      return;
    }

    setCaretToLogicalEnd(element);

    return;
  }

  if (element instanceof HTMLTextAreaElement) {
    setCaretToLogicalEnd(element);
  }
}

/**
 * RHF `reset()` and other controlled updates commit after the dialog open-focus
 * path; a single rAF often runs before the DOM/value update, so the browser
 * snaps the caret back to index 0. Defer once more so selection runs after
 * controlled fields have applied.
 */
export function scheduleSelectEndAfterControlledUpdate(
  element: HTMLElement
): void {
  const apply = () => {
    selectEndOfInputValue(element);
  };

  requestAnimationFrame(() => {
    apply();
    window.setTimeout(apply, 0);
  });
}
