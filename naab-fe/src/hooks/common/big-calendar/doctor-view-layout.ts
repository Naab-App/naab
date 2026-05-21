import { useCallback, useLayoutEffect, useRef, useState } from 'react';

const MIN_COLUMN_WIDTH = 240;
const TIME_COLUMN_WIDTH = 72;
const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const SCROLL_THRESHOLD_PX = 80;
const SCROLL_THROTTLE_MS = 100;
const COLUMN_THROTTLE_MS = 150;

interface DoctorViewLayoutPropsHook {
  scrollAreaRef: React.RefObject<HTMLDivElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  doctorCount: number;
  isDraggingRef: React.RefObject<boolean>;
}

interface DoctorViewScrollState {
  scrollTop: number;
  viewportHeight: number;
}

export function useDoctorViewLayout(props: DoctorViewLayoutPropsHook) {
  const [columnWidth, setColumnWidth] = useState(MIN_COLUMN_WIDTH);
  const [viewportElement, setViewportElement] = useState<HTMLElement | null>(
    null
  );
  const [scrollState, setScrollState] = useState<DoctorViewScrollState>({
    scrollTop: 0,
    viewportHeight: 0
  });
  const scrollStateRef = useRef(scrollState);

  const commitScrollState = useCallback((next: DoctorViewScrollState) => {
    const prev = scrollStateRef.current;
    if (
      prev.scrollTop === next.scrollTop &&
      prev.viewportHeight === next.viewportHeight
    ) {
      return;
    }
    scrollStateRef.current = next;
    setScrollState(next);
  }, []);

  useLayoutEffect(() => {
    const scrollArea = props.scrollAreaRef.current;
    if (!scrollArea) {
      setViewportElement(null);

      return;
    }

    const viewport = scrollArea.querySelector<HTMLElement>(VIEWPORT_SELECTOR);
    setViewportElement(viewport ?? null);
    if (!viewport) return;

    let lastScrollUpdate = 0;
    const runScrollUpdate = () => {
      const next = {
        scrollTop: viewport.scrollTop,
        viewportHeight: viewport.clientHeight
      };
      const prev = scrollStateRef.current;
      const now = Date.now();
      if (
        !props.isDraggingRef.current &&
        Math.abs(next.scrollTop - prev.scrollTop) < SCROLL_THRESHOLD_PX &&
        prev.viewportHeight === next.viewportHeight &&
        now - lastScrollUpdate < SCROLL_THROTTLE_MS
      ) {
        return;
      }
      lastScrollUpdate = now;
      commitScrollState(next);
    };

    runScrollUpdate();

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        runScrollUpdate();
      });
    };

    const observer = new ResizeObserver(runScrollUpdate);
    observer.observe(viewport);
    viewport.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
      viewport.removeEventListener('scroll', onScroll);
    };
  }, [commitScrollState, props.scrollAreaRef, props.isDraggingRef]);

  useLayoutEffect(() => {
    const container = props.containerRef.current;
    if (!container) return;

    let lastRun = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const runUpdate = () => {
      const availableWidth = Math.max(
        container.offsetWidth - TIME_COLUMN_WIDTH,
        MIN_COLUMN_WIDTH
      );
      const visibleDoctorCount = Math.max(
        1,
        Math.min(
          Math.floor(availableWidth / MIN_COLUMN_WIDTH),
          props.doctorCount
        )
      );
      setColumnWidth(
        Math.max(
          MIN_COLUMN_WIDTH,
          Math.floor(availableWidth / visibleDoctorCount)
        )
      );
    };

    const scheduleUpdate = () => {
      const now = Date.now();
      const elapsed = now - lastRun;
      if (elapsed >= COLUMN_THROTTLE_MS || lastRun === 0) {
        lastRun = now;
        runUpdate();
        if (timeoutId !== null) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }

        return;
      }
      if (timeoutId !== null) return;
      timeoutId = setTimeout(() => {
        timeoutId = null;
        lastRun = Date.now();
        runUpdate();
      }, COLUMN_THROTTLE_MS - elapsed);
    };

    runUpdate();
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(container);

    return () => {
      observer.disconnect();
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, [props.doctorCount, props.containerRef]);

  const syncScrollState = useCallback(() => {
    if (!viewportElement) return;
    commitScrollState({
      scrollTop: viewportElement.scrollTop,
      viewportHeight: viewportElement.clientHeight
    });
  }, [commitScrollState, viewportElement]);

  return {
    columnWidth,
    viewportElement,
    scrollState,
    syncScrollState
  };
}
