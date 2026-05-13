export interface TouchScreenState {
  isPrimaryTouch: boolean;
  hasTouchCapability: boolean;
}

export function detectTouchScreen(): TouchScreenState {
  if (typeof window === 'undefined') {
    return { isPrimaryTouch: false, hasTouchCapability: false };
  }

  const canUseMatchMedia = typeof window.matchMedia === 'function';
  const maxTouchPoints =
    typeof navigator === 'undefined' ? 0 : navigator.maxTouchPoints;

  const isPrimaryTouch =
    canUseMatchMedia &&
    window.matchMedia('(pointer: coarse)').matches &&
    window.matchMedia('(hover: none)').matches;

  const hasTouchCapability =
    maxTouchPoints > 0 ||
    (canUseMatchMedia && window.matchMedia('(any-pointer: coarse)').matches);

  return { isPrimaryTouch, hasTouchCapability };
}

export function hasTouchScreenCapability(): boolean {
  return detectTouchScreen().hasTouchCapability;
}
