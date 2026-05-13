import { useEffect, useState } from 'react';
import {
  type TouchScreenState,
  detectTouchScreen
} from '@/utils/common/touch-screen';

export function useTouchScreen(): TouchScreenState {
  const [state, setState] = useState(detectTouchScreen);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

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
