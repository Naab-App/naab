export const REDUCED_MOTION_MEDIA_QUERY = '(prefers-reduced-motion: reduce)';

let reducedMotionMediaQuery: MediaQueryList | null = null;

function getReducedMotionMediaQuery(): MediaQueryList | null {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return null;
  }

  reducedMotionMediaQuery ??= window.matchMedia(REDUCED_MOTION_MEDIA_QUERY);

  return reducedMotionMediaQuery;
}

export function systemPrefersReducedMotion(): boolean {
  return getReducedMotionMediaQuery()?.matches ?? false;
}

export function appReducedMotionEnabled(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.dataset.reduceMotion === 'true'
  );
}

export function isReducedMotionActive(): boolean {
  return systemPrefersReducedMotion() || appReducedMotionEnabled();
}

export function subscribeSystemReducedMotion(callback: () => void): () => void {
  const mediaQuery = getReducedMotionMediaQuery();
  if (!mediaQuery) {
    return () => undefined;
  }

  const listener = () => {
    callback();
  };

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', listener);

    return () => {
      mediaQuery.removeEventListener('change', listener);
    };
  }

  mediaQuery.addListener(listener);

  return () => {
    mediaQuery.removeListener(listener);
  };
}
