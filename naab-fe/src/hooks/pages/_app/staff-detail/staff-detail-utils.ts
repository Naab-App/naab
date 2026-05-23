export function areStringSetsEqual(a: Set<string>, b: Set<string>) {
  if (a === b) return true;
  if (a.size !== b.size) return false;

  for (const value of a) {
    if (!b.has(value)) return false;
  }

  return true;
}

export function getKeyboardEventTarget(event: KeyboardEvent): HTMLElement | null {
  if (event.target instanceof HTMLElement) {
    return event.target;
  }

  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
}

export function shouldDeferEnterSaveToFocusedElement(target: HTMLElement | null) {
  return !!target?.closest('button, a[href]');
}
