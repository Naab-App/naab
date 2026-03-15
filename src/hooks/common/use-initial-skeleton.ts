import { useEffect, useState } from 'react';

interface UseInitialSkeletonOptions {
  enabled?: boolean;
  minDurationMs?: number;
}

export function useInitialSkeleton(options: UseInitialSkeletonOptions = {}) {
  const enabled = options.enabled ?? false;
  const minDurationMs = options.minDurationMs ?? 450;
  const [shouldShow] = useState(enabled);
  const [isVisible, setIsVisible] = useState(enabled);

  useEffect(() => {
    if (!shouldShow) {
      return;
    }
    const timeoutId = window.setTimeout(() => {
      setIsVisible(false);
    }, minDurationMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [minDurationMs, shouldShow]);

  return isVisible;
}
