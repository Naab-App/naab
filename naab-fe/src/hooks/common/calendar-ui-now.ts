import { useSyncExternalStore } from 'react';

const CALENDAR_UI_NOW_TICK_MS = 30_000;

let snapshot = new Date();
const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;

function subscribe(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);

  if (listeners.size === 1) {
    snapshot = new Date();
    intervalId = setInterval(() => {
      snapshot = new Date();
      listeners.forEach((listener) => listener());
    }, CALENDAR_UI_NOW_TICK_MS);
  }

  return () => {
    listeners.delete(onStoreChange);
    if (listeners.size === 0 && intervalId != null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };
}

function getSnapshot(): Date {
  return snapshot;
}

export function useCalendarUiNow(): Date {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
