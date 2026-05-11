import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

const MIN_COLUMN_WIDTH = 240;
const TIME_COLUMN_WIDTH = 72;
const VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';
const SCROLL_THRESHOLD_PX = 80;
const SCROLL_THROTTLE_MS = 100;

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
    const previous = scrollStateRef.current;
    if (
      previous.scrollTop === next.scrollTop &&
      previous.viewportHeight === next.viewportHeight
    ) {
      return;
    }

    scrollStateRef.current = next;
    setScrollState(next);
  }, []);

  useEffect(() => {
    scrollStateRef.current = scrollState;
  }, [scrollState]);

  useLayoutEffect(() => {
    const scrollArea = props.scrollAreaRef.current;
    if (!scrollArea) {
      setViewportElement(null);

      return;
    }

    const viewport = scrollArea.querySelector<HTMLElement>(VIEWPORT_SELECTOR);
    setViewportElement(viewport ?? null);
    if (!viewport) {
      return;
    }

    let lastScrollUpdate = 0;
    const runScrollUpdate = () => {
      const next = {
        scrollTop: viewport.scrollTop,
        viewportHeight: viewport.clientHeight
      };
      const previous = scrollStateRef.current;
      const scrollDelta = Math.abs(next.scrollTop - previous.scrollTop);
      const viewportChanged = previous.viewportHeight !== next.viewportHeight;
      const isDragging = props.isDraggingRef.current;
      const now = Date.now();
      const timeSinceLastUpdate = now - lastScrollUpdate;
      const skipped =
        !isDragging &&
        scrollDelta < SCROLL_THRESHOLD_PX &&
        !viewportChanged &&
        timeSinceLastUpdate < SCROLL_THROTTLE_MS;
      if (skipped) {
        return;
      }

      lastScrollUpdate = now;
      commitScrollState(next);
    };

    runScrollUpdate();

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        runScrollUpdate();
      });
    };

    const observer = new ResizeObserver(runScrollUpdate);
    observer.observe(viewport);
    viewport.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
      viewport.removeEventListener('scroll', handleScroll);
    };
  }, [commitScrollState, props.scrollAreaRef, props.isDraggingRef]);

  useLayoutEffect(() => {
    const THROTTLE_MS = 150;
    let lastRun = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const runUpdate = () => {
      const container = props.containerRef.current;
      if (!container) return;
      const availableWidth = Math.max(
        container.offsetWidth - TIME_COLUMN_WIDTH,
        MIN_COLUMN_WIDTH
      );
      const visibleDoctorSlots = Math.max(
        1,
        Math.floor(availableWidth / MIN_COLUMN_WIDTH)
      );
      const visibleDoctorCount = Math.max(
        1,
        Math.min(visibleDoctorSlots, props.doctorCount)
      );
      const calculatedWidth = Math.max(
        MIN_COLUMN_WIDTH,
        Math.floor(availableWidth / visibleDoctorCount)
      );
      setColumnWidth(calculatedWidth);
    };

    const updateColumnWidth = () => {
      const now = Date.now();
      const elapsed = now - lastRun;
      if (elapsed >= THROTTLE_MS || lastRun === 0) {
        lastRun = now;
        runUpdate();
        if (timeoutId !== null) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
      } else if (timeoutId === null) {
        timeoutId = setTimeout(() => {
          timeoutId = null;
          lastRun = Date.now();
          runUpdate();
        }, THROTTLE_MS - elapsed);
      }
    };

    runUpdate();
    const observer = new ResizeObserver(updateColumnWidth);
    if (props.containerRef.current) {
      observer.observe(props.containerRef.current);
    }

    return () => {
      observer.disconnect();
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, [props.doctorCount, props.containerRef]);

  const syncScrollState = useCallback(() => {
    if (!viewportElement) {
      return;
    }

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
