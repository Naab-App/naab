import { useEffect, useState } from 'react';

const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536
} as const;

type BreakpointKey = keyof typeof BREAKPOINTS;

interface BreakpointState {
  width: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isAbove: (breakpoint: BreakpointKey) => boolean;
  isBelow: (breakpoint: BreakpointKey) => boolean;
}

export function useBreakpoint(): BreakpointState {
  const [width, setWidth] = useState(() => {
    if (typeof window === 'undefined') return BREAKPOINTS.xl;
    return window.innerWidth;
  });

  useEffect(() => {
    const handleResize = () => {
      setWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isAbove = (breakpoint: BreakpointKey) =>
    width >= BREAKPOINTS[breakpoint];
  const isBelow = (breakpoint: BreakpointKey) =>
    width < BREAKPOINTS[breakpoint];

  return {
    width,
    isMobile: width < BREAKPOINTS.md,
    isTablet: width >= BREAKPOINTS.md && width < BREAKPOINTS.lg,
    isDesktop: width >= BREAKPOINTS.lg,
    isAbove,
    isBelow
  };
}
