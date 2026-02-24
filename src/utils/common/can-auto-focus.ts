const DESKTOP_MIN_WIDTH = 1536;

export function canAutoFocus(): boolean {
  if (typeof window === 'undefined') return false;

  if (window.innerWidth >= DESKTOP_MIN_WIDTH) return true;

  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
  const hasHover = window.matchMedia('(hover: hover)').matches;

  return hasFinePointer && hasHover;
}
