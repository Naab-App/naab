function writeTextWithLegacyClipboard(text: string): boolean {
  if (typeof document === 'undefined' || !document.body) {
    return false;
  }

  const activeElement =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const selection = document.getSelection();
  const selectedRanges: Range[] = [];

  if (selection) {
    for (let index = 0; index < selection.rangeCount; index++) {
      selectedRanges.push(selection.getRangeAt(index));
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.readOnly = true;
  textarea.style.cssText =
    'position:fixed;inset-inline-start:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';

  document.body.append(textarea);
  textarea.focus({ preventScroll: true });
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
    const currentSelection = document.getSelection();
    if (currentSelection) {
      currentSelection.removeAllRanges();
      for (const range of selectedRanges) {
        currentSelection.addRange(range);
      }
    }
    activeElement?.focus({ preventScroll: true });
  }
}

export async function writeClipboardText(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);

      return true;
    } catch {
      return writeTextWithLegacyClipboard(text);
    }
  }

  return writeTextWithLegacyClipboard(text);
}
