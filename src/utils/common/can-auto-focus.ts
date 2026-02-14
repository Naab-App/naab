const AUTO_FOCUS_MIN_WIDTH = 1536;

export function canAutoFocus(): boolean {
  if (typeof window === 'undefined') return false;

  return window.innerWidth >= AUTO_FOCUS_MIN_WIDTH;
}
