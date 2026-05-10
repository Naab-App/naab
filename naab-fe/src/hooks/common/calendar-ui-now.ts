import { useSyncExternalStore } from 'react';

const CALENDAR_UI_NOW_TICK_MS = 30_000;

let calendarUiNow = new Date();
const calendarUiNowListeners = new Set<() => void>();
let calendarUiNowIntervalId: ReturnType<typeof setInterval> | null = null;

function ensureCalendarUiNowInterval(): void {
  if (calendarUiNowIntervalId != null) {
    return;
  }

  calendarUiNowIntervalId = setInterval(() => {
    calendarUiNow = new Date();
    calendarUiNowListeners.forEach((listener) => {
      listener();
    });
  }, CALENDAR_UI_NOW_TICK_MS);
}

function subscribeCalendarUiNow(onStoreChange: () => void): () => void {
  calendarUiNowListeners.add(onStoreChange);
  ensureCalendarUiNowInterval();

  return () => {
    calendarUiNowListeners.delete(onStoreChange);
    if (calendarUiNowListeners.size === 0 && calendarUiNowIntervalId != null) {
      clearInterval(calendarUiNowIntervalId);
      calendarUiNowIntervalId = null;
    }
  };
}

function getCalendarUiNowSnapshot(): Date {
  return calendarUiNow;
}

function getServerCalendarUiNowSnapshot(): Date {
  return calendarUiNow;
}

export function useCalendarUiNow(): Date {
  return useSyncExternalStore(
    subscribeCalendarUiNow,
    getCalendarUiNowSnapshot,
    getServerCalendarUiNowSnapshot
  );
}
