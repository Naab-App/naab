import * as React from 'react';
import {
  getPressPreviewIndicatorPosition,
  isPointWithinRect
} from '@/utils/common/tab-indicator-preview';

interface TabIndicatorPosition {
  left: number;
  width: number;
}

interface TabIndicatorPropsHook {
  activeTab: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

const POINTER_MOVE_CANCEL_THRESHOLD_PX = 10;
const POINTER_UP_COMMIT_GRACE_MS = 180;

export function useTabIndicator(props: TabIndicatorPropsHook) {
  const [activeIndicatorStyle, setActiveIndicatorStyle] =
    React.useState<TabIndicatorPosition | null>(null);
  const [previewIndicatorStyle, setPreviewIndicatorStyle] =
    React.useState<TabIndicatorPosition | null>(null);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const tabRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevActiveTab = React.useRef(props.activeTab);
  const pressedTabRef = React.useRef<string | null>(null);
  const pressedPointerRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
  } | null>(null);
  const previewCleanupTimeoutRef = React.useRef<number | null>(null);
  const detachPointerListenersRef = React.useRef<(() => void) | null>(null);

  const registerTab = React.useCallback(
    (value: string, element: HTMLButtonElement | null) => {
      if (element) tabRefs.current.set(value, element);
      else tabRefs.current.delete(value);
    },
    []
  );

  const clearScheduledPreviewCleanup = React.useCallback(() => {
    if (previewCleanupTimeoutRef.current === null) return;
    window.clearTimeout(previewCleanupTimeoutRef.current);
    previewCleanupTimeoutRef.current = null;
  }, []);

  const detachPointerListeners = React.useCallback(() => {
    detachPointerListenersRef.current?.();
    detachPointerListenersRef.current = null;
  }, []);

  const clearPreview = React.useCallback(() => {
    pressedTabRef.current = null;
    pressedPointerRef.current = null;
    clearScheduledPreviewCleanup();
    detachPointerListeners();
    setPreviewIndicatorStyle(null);
  }, [clearScheduledPreviewCleanup, detachPointerListeners]);

  const measureIndicator = React.useCallback(
    (value: string): TabIndicatorPosition | null => {
      const activeButton = tabRefs.current.get(value);
      const container = props.containerRef.current;
      if (!activeButton || !container) return null;
      const containerRect = container.getBoundingClientRect();
      const buttonRect = activeButton.getBoundingClientRect();

      return {
        left: buttonRect.left - containerRect.left,
        width: buttonRect.width
      };
    },
    [props.containerRef]
  );

  const getPressPreviewStyle = React.useCallback(
    (pressedTab: string | null) => {
      if (!pressedTab) return null;
      const activePosition = measureIndicator(props.activeTab);
      const targetPosition = measureIndicator(pressedTab);

      return activePosition && targetPosition
        ? getPressPreviewIndicatorPosition({
            activePosition,
            targetPosition
          })
        : null;
    },
    [measureIndicator, props.activeTab]
  );

  const updateIndicator = React.useCallback(() => {
    setActiveIndicatorStyle(measureIndicator(props.activeTab));
    setPreviewIndicatorStyle(getPressPreviewStyle(pressedTabRef.current));
  }, [getPressPreviewStyle, measureIndicator, props.activeTab]);

  const attachPointerListeners = React.useCallback(() => {
    detachPointerListeners();

    const handlePointerMove = (event: PointerEvent) => {
      const pressedPointer = pressedPointerRef.current;
      if (!pressedPointer || event.pointerId !== pressedPointer.pointerId) {
        return;
      }
      if (
        Math.abs(event.clientX - pressedPointer.startX) >
          POINTER_MOVE_CANCEL_THRESHOLD_PX ||
        Math.abs(event.clientY - pressedPointer.startY) >
          POINTER_MOVE_CANCEL_THRESHOLD_PX
      ) {
        clearPreview();
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      const pressedPointer = pressedPointerRef.current;
      const pressedTab = pressedTabRef.current;
      if (
        !pressedPointer ||
        event.pointerId !== pressedPointer.pointerId ||
        !pressedTab
      ) {
        return;
      }
      pressedPointerRef.current = null;
      detachPointerListeners();
      const pressedElement = tabRefs.current.get(pressedTab);
      if (
        !pressedElement ||
        !isPointWithinRect(
          pressedElement.getBoundingClientRect(),
          event.clientX,
          event.clientY
        )
      ) {
        clearPreview();

        return;
      }
      previewCleanupTimeoutRef.current = window.setTimeout(
        clearPreview,
        POINTER_UP_COMMIT_GRACE_MS
      );
    };

    const handlePointerCancel = () => {
      clearPreview();
    };

    window.addEventListener('pointermove', handlePointerMove, true);
    window.addEventListener('pointerup', handlePointerUp, true);
    window.addEventListener('pointercancel', handlePointerCancel, true);
    window.addEventListener('blur', handlePointerCancel);

    detachPointerListenersRef.current = () => {
      window.removeEventListener('pointermove', handlePointerMove, true);
      window.removeEventListener('pointerup', handlePointerUp, true);
      window.removeEventListener('pointercancel', handlePointerCancel, true);
      window.removeEventListener('blur', handlePointerCancel);
    };
  }, [clearPreview, detachPointerListeners]);

  const handlePointerDown = React.useCallback(
    (value: string, event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 || value === props.activeTab) return;
      clearScheduledPreviewCleanup();
      const preview = getPressPreviewStyle(value);
      if (!preview) return;
      pressedTabRef.current = value;
      pressedPointerRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY
      };
      setShouldAnimate(true);
      setPreviewIndicatorStyle(preview);
      attachPointerListeners();
    },
    [
      attachPointerListeners,
      clearScheduledPreviewCleanup,
      getPressPreviewStyle,
      props.activeTab
    ]
  );

  const syncIndicatorLayout = React.useCallback(() => {
    setShouldAnimate(false);
    updateIndicator();
  }, [updateIndicator]);

  React.useEffect(
    () => () => {
      clearScheduledPreviewCleanup();
      detachPointerListeners();
    },
    [clearScheduledPreviewCleanup, detachPointerListeners]
  );

  React.useEffect(() => {
    const isTabChange = prevActiveTab.current !== props.activeTab;
    prevActiveTab.current = props.activeTab;
    setShouldAnimate(isTabChange);
    updateIndicator();
    if (!isTabChange) return;
    clearPreview();
    const activeButton = tabRefs.current.get(props.activeTab);
    if (!activeButton) return;
    const scrollActiveTabIntoView = () => {
      activeButton.scrollIntoView({
        behavior: 'auto',
        block: 'nearest',
        inline: 'nearest'
      });
    };
    scrollActiveTabIntoView();
    requestAnimationFrame(scrollActiveTabIntoView);
  }, [clearPreview, props.activeTab, updateIndicator]);

  React.useEffect(() => {
    const container = props.containerRef.current;
    if (!container) return;
    const resizeObserver = new ResizeObserver(syncIndicatorLayout);
    resizeObserver.observe(container);
    tabRefs.current.forEach((element) => resizeObserver.observe(element));

    return () => resizeObserver.disconnect();
  }, [props.containerRef, syncIndicatorLayout]);

  React.useEffect(() => {
    const scrollRoot = props.scrollContainerRef?.current;
    if (!scrollRoot) return;
    scrollRoot.addEventListener('scroll', syncIndicatorLayout, {
      passive: true
    });

    return () => scrollRoot.removeEventListener('scroll', syncIndicatorLayout);
  }, [props.scrollContainerRef, syncIndicatorLayout]);

  return {
    indicatorStyle: previewIndicatorStyle ?? activeIndicatorStyle,
    shouldAnimate,
    registerTab,
    handlePointerDown
  };
}
