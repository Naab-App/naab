import { useSyncExternalStore } from 'react';

const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536
} as const;

type BreakpointKey = keyof typeof BREAKPOINTS;

export function useBreakpoint() {
  const width = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener('resize', onStoreChange);
      return () => window.removeEventListener('resize', onStoreChange);
    },
    () => window.innerWidth,
    () => BREAKPOINTS.xl
  );

  return {
    width,
    isMobile: width < BREAKPOINTS.md,
    isTablet: width >= BREAKPOINTS.md && width < BREAKPOINTS.lg,
    isDesktop: width >= BREAKPOINTS.lg,
    isAbove: (breakpoint: BreakpointKey) =>
      width >= BREAKPOINTS[breakpoint],
    isBelow: (breakpoint: BreakpointKey) =>
      width < BREAKPOINTS[breakpoint]
  };
}
