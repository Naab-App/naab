import { useCallback, useLayoutEffect, useRef, useState } from 'react';

const MIN_COLUMN_WIDTH = 240;
const TIME_COLUMN_WIDTH = 72;
const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const SCROLL_THRESHOLD_PX = 80;
const SCROLL_THROTTLE_MS = 100;

interface DoctorViewLayoutPropsHook {
  scrollAreaRef: React.RefObject<HTMLDivElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  doctorCount: number;
}

interface DoctorViewScrollState {
  scrollTop: number;
  viewportHeight: number;
}

function readScrollState(viewport: HTMLElement): DoctorViewScrollState {
  return {
    scrollTop: viewport.scrollTop,
    viewportHeight: viewport.clientHeight
  };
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
    const updateScrollState = () => {
      const next = readScrollState(viewport);
      const prev = scrollStateRef.current;
      const now = Date.now();
      if (
        Math.abs(next.scrollTop - prev.scrollTop) < SCROLL_THRESHOLD_PX &&
        prev.viewportHeight === next.viewportHeight &&
        now - lastScrollUpdate < SCROLL_THROTTLE_MS
      ) {
        return;
      }
      lastScrollUpdate = now;
      commitScrollState(next);
    };

    updateScrollState();

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateScrollState();
      });
    };

    const observer = new ResizeObserver(updateScrollState);
    observer.observe(viewport);
    viewport.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
      viewport.removeEventListener('scroll', onScroll);
    };
  }, [commitScrollState, props.scrollAreaRef]);

  useLayoutEffect(() => {
    const container = props.containerRef.current;
    if (!container) return;

    const updateColumnWidth = () => {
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

    updateColumnWidth();
    const observer = new ResizeObserver(updateColumnWidth);
    observer.observe(container);

    return () => observer.disconnect();
  }, [props.doctorCount, props.containerRef]);

  const syncScrollState = useCallback(() => {
    if (!viewportElement) return;
    commitScrollState(readScrollState(viewportElement));
  }, [commitScrollState, viewportElement]);

  return {
    columnWidth,
    viewportElement,
    scrollState,
    syncScrollState
  };
}
