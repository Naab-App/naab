import { useSyncExternalStore } from 'react';

const TICK_MS = 30_000;

let now = new Date();
const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | undefined;

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  intervalId ??= setInterval(() => {
    now = new Date();
    listeners.forEach((listener) => listener());
  }, TICK_MS);

  return () => {
    listeners.delete(onStoreChange);
    if (listeners.size === 0 && intervalId !== undefined) {
      clearInterval(intervalId);
      intervalId = undefined;
    }
  };
}

function getSnapshot(): Date {
  return now;
}

export function useCalendarUiNow(): Date {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
