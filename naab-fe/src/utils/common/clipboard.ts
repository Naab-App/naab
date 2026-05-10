function restoreSelection(ranges: Range[]): void {
  const selection = document.getSelection();
  if (!selection) {
    return;
  }

  selection.removeAllRanges();

  for (const range of ranges) {
    selection.addRange(range);
  }
}

function writeTextWithLegacyClipboard(text: string): boolean {
  if (typeof document === 'undefined' || !document.body) {
    return false;
  }

  const activeElement =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const selection = document.getSelection();
  const selectedRanges = selection
    ? Array.from({ length: selection.rangeCount }, (_, index) =>
        selection.getRangeAt(index)
      )
    : [];
  const textarea = document.createElement('textarea');

  textarea.value = text;
  textarea.readOnly = true;
  textarea.style.position = 'fixed';
  textarea.style.insetInlineStart = '-9999px';
  textarea.style.top = '0';
  textarea.style.width = '1px';
  textarea.style.height = '1px';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';

  document.body.append(textarea);
  textarea.focus({ preventScroll: true });
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
    restoreSelection(selectedRanges);
    activeElement?.focus({ preventScroll: true });
  }
}

export async function writeClipboardText(text: string): Promise<boolean> {
  const clipboard =
    typeof navigator === 'undefined' ? undefined : navigator.clipboard;

  if (typeof clipboard?.writeText === 'function') {
    try {
      await clipboard.writeText(text);

      return true;
    } catch {
      return writeTextWithLegacyClipboard(text);
    }
  }

  return writeTextWithLegacyClipboard(text);
}
