import { useSyncExternalStore } from 'react';

const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536
} as const;

type BreakpointKey = keyof typeof BREAKPOINTS;
const { md, lg, xl } = BREAKPOINTS;

function subscribeWidth(onStoreChange: () => void) {
  window.addEventListener('resize', onStoreChange);

  return () => window.removeEventListener('resize', onStoreChange);
}

function getWidthSnapshot() {
  return typeof window === 'undefined' ? xl : window.innerWidth;
}

export function useBreakpoint() {
  const width = useSyncExternalStore(
    subscribeWidth,
    getWidthSnapshot,
    () => xl
  );

  return {
    width,
    isMobile: width < md,
    isTablet: width >= md && width < lg,
    isDesktop: width >= lg,
    isAbove: (breakpoint: BreakpointKey) => width >= BREAKPOINTS[breakpoint],
    isBelow: (breakpoint: BreakpointKey) => width < BREAKPOINTS[breakpoint]
  };
}
