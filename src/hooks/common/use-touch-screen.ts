import { useEffect, useState } from 'react';

function detectTouchScreen(): boolean {
  if (typeof window === 'undefined') return false;

  return (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(hover: none)').matches ||
    navigator.maxTouchPoints > 0
  );
}

export function useTouchScreen(): boolean {
  const [isTouchScreen, setIsTouchScreen] = useState(detectTouchScreen);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const pointerQuery = window.matchMedia('(pointer: coarse)');
    const hoverQuery = window.matchMedia('(hover: none)');
    const updateTouchScreen = () => {
      setIsTouchScreen(detectTouchScreen());
    };

    updateTouchScreen();
    pointerQuery.addEventListener('change', updateTouchScreen);
    hoverQuery.addEventListener('change', updateTouchScreen);

    return () => {
      pointerQuery.removeEventListener('change', updateTouchScreen);
      hoverQuery.removeEventListener('change', updateTouchScreen);
    };
  }, []);

  return isTouchScreen;
}
