import { useEffect, useState } from 'react';

interface TouchScreenState {
  isPrimaryTouch: boolean;
  hasTouchCapability: boolean;
}

function detectTouchScreen(): TouchScreenState {
  if (typeof window === 'undefined') {
    return { isPrimaryTouch: false, hasTouchCapability: false };
  }

  const isPrimaryTouch =
    window.matchMedia('(pointer: coarse)').matches &&
    window.matchMedia('(hover: none)').matches;

  const hasTouchCapability =
    window.matchMedia('(any-pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0;

  return { isPrimaryTouch, hasTouchCapability };
}

export function useTouchScreen(): TouchScreenState {
  const [state, setState] = useState(detectTouchScreen);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const pointerQuery = window.matchMedia('(pointer: coarse)');
    const hoverQuery = window.matchMedia('(hover: none)');
    const anyPointerQuery = window.matchMedia('(any-pointer: coarse)');
    const update = () => {
      const next = detectTouchScreen();
      setState((prev) =>
        prev.isPrimaryTouch === next.isPrimaryTouch &&
        prev.hasTouchCapability === next.hasTouchCapability
          ? prev
          : next
      );
    };

    update();
    pointerQuery.addEventListener('change', update);
    hoverQuery.addEventListener('change', update);
    anyPointerQuery.addEventListener('change', update);

    return () => {
      pointerQuery.removeEventListener('change', update);
      hoverQuery.removeEventListener('change', update);
      anyPointerQuery.removeEventListener('change', update);
    };
  }, []);

  return state;
}
