import { useCallback, useRef } from 'react';

export function useThrottledCallback<T extends (...args: Parameters<T>) => void>(
  callback: T,
  delay: number
): T {
  const lastCallRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestArgsRef = useRef<Parameters<T> | null>(null);

  return useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();
      latestArgsRef.current = args;

      if (now - lastCallRef.current >= delay) {
        lastCallRef.current = now;
        callback(...args);
        return;
      }

      if (timeoutRef.current) {
        return;
      }

      const remaining = delay - (now - lastCallRef.current);
      timeoutRef.current = setTimeout(() => {
        if (latestArgsRef.current) {
          lastCallRef.current = Date.now();
          callback(...(latestArgsRef.current as Parameters<T>));
        }
        timeoutRef.current = null;
      }, remaining);
    },
    [callback, delay]
  ) as T;
}
