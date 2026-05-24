import { useEffect, useRef } from 'react';
import { getTimePartsInTimeZone } from '@/utils/common/time-zone';

interface UseScrollToNowOptions {
  viewportElement: HTMLElement | null;
  selectedTimeZone: string;
  earliestEventHour: number;
  pixelsPerHour: number;
  scrollKey?: string | number;
  enabled?: boolean;
}

export function useScrollToNow(options: UseScrollToNowOptions) {
  const hasScrolledRef = useRef(false);
  const lastTargetRef = useRef<{
    key: string | number | undefined;
    timeZone: string;
  } | null>(null);

  useEffect(() => {
    const target = {
      key: options.scrollKey,
      timeZone: options.selectedTimeZone
    };
    const lastTarget = lastTargetRef.current;
    if (
      lastTarget?.key !== target.key ||
      lastTarget?.timeZone !== target.timeZone
    ) {
      hasScrolledRef.current = false;
      lastTargetRef.current = target;
    }
  }, [options.scrollKey, options.selectedTimeZone]);

  useEffect(() => {
    if (options.enabled === false) return;
    if (hasScrolledRef.current || !options.viewportElement) return;
    if (!options.selectedTimeZone) return;

    const nowParts = getTimePartsInTimeZone(
      new Date(),
      options.selectedTimeZone
    );
    const targetMinutes = nowParts.hour * 60 + nowParts.minute;
    const firstVisibleMinute = options.earliestEventHour * 60;
    const minutesFromTop = Math.max(0, targetMinutes - firstVisibleMinute);
    const targetScrollTop =
      (minutesFromTop / 60) * options.pixelsPerHour -
      options.viewportElement.clientHeight / 2;
    const maxScrollTop = Math.max(
      0,
      options.viewportElement.scrollHeight -
        options.viewportElement.clientHeight
    );

    options.viewportElement.scrollTop = Math.min(
      maxScrollTop,
      Math.max(0, targetScrollTop)
    );
    hasScrolledRef.current = true;
  }, [
    options.enabled,
    options.earliestEventHour,
    options.pixelsPerHour,
    options.selectedTimeZone,
    options.viewportElement
  ]);
}
