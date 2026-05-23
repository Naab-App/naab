export interface TouchScreenState {
  isPrimaryTouch: boolean;
  hasTouchCapability: boolean;
}

export const TOUCH_SCREEN_SERVER_SNAPSHOT: TouchScreenState = {
  isPrimaryTouch: false,
  hasTouchCapability: false
};

const TOUCH_SCREEN_MEDIA_QUERIES = [
  '(pointer: coarse)',
  '(hover: none)',
  '(any-pointer: coarse)'
] as const;

let snapshot = TOUCH_SCREEN_SERVER_SNAPSHOT;

export function detectTouchScreen(): TouchScreenState {
  if (typeof window === 'undefined') {
    return TOUCH_SCREEN_SERVER_SNAPSHOT;
  }

  const canUseMatchMedia = typeof window.matchMedia === 'function';
  const maxTouchPoints =
    typeof navigator === 'undefined' ? 0 : navigator.maxTouchPoints;

  const isPrimaryTouch =
    canUseMatchMedia &&
    window.matchMedia(TOUCH_SCREEN_MEDIA_QUERIES[0]).matches &&
    window.matchMedia(TOUCH_SCREEN_MEDIA_QUERIES[1]).matches;

  const hasTouchCapability =
    maxTouchPoints > 0 ||
    (canUseMatchMedia &&
      window.matchMedia(TOUCH_SCREEN_MEDIA_QUERIES[2]).matches);

  return { isPrimaryTouch, hasTouchCapability };
}

export function readTouchScreenSnapshot(): TouchScreenState {
  const next = detectTouchScreen();
  if (
    snapshot.isPrimaryTouch === next.isPrimaryTouch &&
    snapshot.hasTouchCapability === next.hasTouchCapability
  ) {
    return snapshot;
  }
  snapshot = next;
  return snapshot;
}

export function subscribeTouchScreen(listener: () => void) {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return () => undefined;
  }

  const queries = TOUCH_SCREEN_MEDIA_QUERIES.map((query) =>
    window.matchMedia(query)
  );
  queries.forEach((mq) => mq.addEventListener('change', listener));

  return () => {
    queries.forEach((mq) => mq.removeEventListener('change', listener));
  };
}

export function hasTouchScreenCapability(): boolean {
  return detectTouchScreen().hasTouchCapability;
}
