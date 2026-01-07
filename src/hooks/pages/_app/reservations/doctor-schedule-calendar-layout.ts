import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_VISIBLE_DOCTORS = 5;
const MIN_COLUMN_WIDTH = 192;
const PIXELS_PER_HOUR = 64;

interface UseDoctorScheduleCalendarLayoutOptions {
  doctorCount: number;
  isToday: boolean;
}

export function useDoctorScheduleCalendarLayout(options: UseDoctorScheduleCalendarLayoutOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const hasScrolledToNow = useRef(false);
  const [columnWidth, setColumnWidth] = useState(MIN_COLUMN_WIDTH);

  const calculateColumnWidth = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const containerWidth = container.offsetWidth;
    const visibleDoctors = Math.min(options.doctorCount, MAX_VISIBLE_DOCTORS);

    if (visibleDoctors === 0) {
      setColumnWidth(MIN_COLUMN_WIDTH);
      return;
    }

    const calculatedWidth = Math.floor(containerWidth / visibleDoctors);
    setColumnWidth(Math.max(calculatedWidth, MIN_COLUMN_WIDTH));
  }, [options.doctorCount]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      calculateColumnWidth();
    });

    observer.observe(container);
    const rafId = requestAnimationFrame(calculateColumnWidth);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [calculateColumnWidth]);

  useEffect(() => {
    if (!options.isToday) return;
    if (hasScrolledToNow.current) return;

    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) return;

    const viewport = scrollArea.querySelector('[data-slot="scroll-area-viewport"]');
    if (!viewport) return;

    const currentHour = new Date().getHours();
    const targetHour = Math.max(0, currentHour - 1);
    const scrollTop = targetHour * PIXELS_PER_HOUR;

    viewport.scrollTop = scrollTop;
    hasScrolledToNow.current = true;
  }, [options.isToday]);

  return {
    containerRef,
    scrollAreaRef,
    columnWidth
  };
}
