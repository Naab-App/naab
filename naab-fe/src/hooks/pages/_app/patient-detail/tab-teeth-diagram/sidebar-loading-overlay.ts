import { useEffect, useRef, useState } from 'react';

const DEFAULT_ENTER_DELAY_MS = 60;
const DEFAULT_MIN_VISIBLE_MS = 260;

interface UseSidebarLoadingOverlayOptions {
  visible: boolean;
  enterDelayMs?: number;
  minVisibleMs?: number;
}

export function useSidebarLoadingOverlay(
  options: UseSidebarLoadingOverlayOptions
) {
  const enterDelayMs = options.enterDelayMs ?? DEFAULT_ENTER_DELAY_MS;
  const minVisibleMs = options.minVisibleMs ?? DEFAULT_MIN_VISIBLE_MS;
  const [displayedVisible, setDisplayedVisible] = useState(options.visible);
  const visibleSinceRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    clearTimer();

    if (options.visible) {
      if (displayedVisible) {
        if (visibleSinceRef.current === 0) {
          visibleSinceRef.current = Date.now();
        }

        return clearTimer;
      }

      timerRef.current = setTimeout(() => {
        visibleSinceRef.current = Date.now();
        setDisplayedVisible(true);
      }, enterDelayMs);

      return clearTimer;
    }

    if (!displayedVisible) {
      return clearTimer;
    }

    const elapsed = Date.now() - visibleSinceRef.current;
    const remaining = Math.max(0, minVisibleMs - elapsed);
    timerRef.current = setTimeout(() => {
      setDisplayedVisible(false);
      visibleSinceRef.current = 0;
    }, remaining);

    return clearTimer;
  }, [displayedVisible, enterDelayMs, minVisibleMs, options.visible]);

  return { displayedVisible };
}
