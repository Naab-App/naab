export interface TouchScreenState {
  isPrimaryTouch: boolean;
  hasTouchCapability: boolean;
}

export function detectTouchScreen(): TouchScreenState {
  if (typeof window === 'undefined') {
    return { isPrimaryTouch: false, hasTouchCapability: false };
  }

  const maxTouchPoints = navigator.maxTouchPoints;
  const matches =
    typeof window.matchMedia === 'function'
      ? (query: string) => window.matchMedia(query).matches
      : () => false;

  return {
    isPrimaryTouch:
      matches('(pointer: coarse)') && matches('(hover: none)'),
    hasTouchCapability:
      maxTouchPoints > 0 || matches('(any-pointer: coarse)')
  };
}

export function hasTouchScreenCapability(): boolean {
  return detectTouchScreen().hasTouchCapability;
}
