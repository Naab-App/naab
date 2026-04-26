
export function canAutoFocus(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return true;
  }

  const anyPointerFine = window.matchMedia('(any-pointer: fine)').matches;

  return (
    anyPointerFine ||
    (!window.matchMedia('(any-pointer: coarse)').matches &&
      (typeof navigator === 'undefined' || navigator.maxTouchPoints <= 0))
  );
}
