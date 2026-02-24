export function canAutoFocus(): boolean {
  if (typeof window === 'undefined') return false;

  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
  const hasHover = window.matchMedia('(hover: hover)').matches;

  return hasFinePointer && hasHover;
}
