import { useSyncExternalStore } from 'react';

const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536
} as const;

type BreakpointKey = keyof typeof BREAKPOINTS;

function subscribeWidth(onStoreChange: () => void) {
  window.addEventListener('resize', onStoreChange);

  return () => window.removeEventListener('resize', onStoreChange);
}

function getWidthSnapshot() {
  return window.innerWidth;
}

export function useBreakpoint() {
  const width = useSyncExternalStore(
    subscribeWidth,
    getWidthSnapshot,
    () => BREAKPOINTS.xl
  );

  return {
    width,
    isMobile: width < BREAKPOINTS.md,
    isTablet: width >= BREAKPOINTS.md && width < BREAKPOINTS.lg,
    isDesktop: width >= BREAKPOINTS.lg,
    isAbove: (breakpoint: BreakpointKey) => width >= BREAKPOINTS[breakpoint],
    isBelow: (breakpoint: BreakpointKey) => width < BREAKPOINTS[breakpoint]
  };
}
