import * as React from 'react';
import {
  getPressPreviewIndicatorPosition,
  isPointWithinRect
} from '@/utils/common/tab-indicator-preview';

interface TabIndicatorProps {
  activeTab: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

interface IndicatorPosition {
  left: number;
  width: number;
}

const MOVE_CANCEL_PX = 10;
const COMMIT_GRACE_MS = 180;

export function useTabIndicator(props: TabIndicatorProps) {
  const [activeStyle, setActiveStyle] =
    React.useState<IndicatorPosition | null>(null);
  const [previewStyle, setPreviewStyle] =
    React.useState<IndicatorPosition | null>(null);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const tabRefs = React.useRef(new Map<string, HTMLButtonElement>());
  const prevActiveTab = React.useRef(props.activeTab);
  const pressedTabRef = React.useRef<string | null>(null);
  const pressedPointerRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
  } | null>(null);
  const previewCleanupRef = React.useRef<number | null>(null);

  const registerTab = React.useCallback(
    (value: string, element: HTMLButtonElement | null) => {
      if (element) tabRefs.current.set(value, element);
      else tabRefs.current.delete(value);
    },
    []
  );

  const clearPreviewTimeout = React.useCallback(() => {
    if (previewCleanupRef.current === null) return;
    window.clearTimeout(previewCleanupRef.current);
    previewCleanupRef.current = null;
  }, []);

  const clearPreview = React.useCallback(() => {
    pressedTabRef.current = null;
    pressedPointerRef.current = null;
    clearPreviewTimeout();
    setPreviewStyle(null);
  }, [clearPreviewTimeout]);

  const measure = React.useCallback(
    (value: string): IndicatorPosition | null => {
      const button = tabRefs.current.get(value);
      const container = props.containerRef.current;
      if (!button || !container) return null;
      const containerRect = container.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();

      return {
        left: buttonRect.left - containerRect.left,
        width: buttonRect.width
      };
    },
    [props.containerRef]
  );

  const previewForTab = React.useCallback(
    (tab: string) => {
      const activePosition = measure(props.activeTab);
      const targetPosition = measure(tab);

      return activePosition && targetPosition
        ? getPressPreviewIndicatorPosition({
            activePosition,
            targetPosition
          })
        : null;
    },
    [measure, props.activeTab]
  );

  const syncIndicator = React.useCallback(() => {
    setActiveStyle(measure(props.activeTab));
    const pressedTab = pressedTabRef.current;
    setPreviewStyle(pressedTab ? previewForTab(pressedTab) : null);
  }, [measure, previewForTab, props.activeTab]);

  const handlePointerDown = React.useCallback(
    (value: string, event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 || value === props.activeTab) return;
      clearPreviewTimeout();
      const preview = previewForTab(value);
      if (!preview) return;
      pressedTabRef.current = value;
      pressedPointerRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY
      };
      setShouldAnimate(true);
      setPreviewStyle(preview);
    },
    [clearPreviewTimeout, previewForTab, props.activeTab]
  );

  React.useEffect(() => {
    if (!previewStyle) return;

    const onPointerMove = (event: PointerEvent) => {
      const pressedPointer = pressedPointerRef.current;
      if (!pressedPointer || event.pointerId !== pressedPointer.pointerId) {
        return;
      }
      if (
        Math.abs(event.clientX - pressedPointer.startX) > MOVE_CANCEL_PX ||
        Math.abs(event.clientY - pressedPointer.startY) > MOVE_CANCEL_PX
      ) {
        clearPreview();
      }
    };

    const onPointerUp = (event: PointerEvent) => {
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
      previewCleanupRef.current = window.setTimeout(
        clearPreview,
        COMMIT_GRACE_MS
      );
    };

    const onPointerCancel = () => clearPreview();

    window.addEventListener('pointermove', onPointerMove, true);
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerCancel, true);
    window.addEventListener('blur', onPointerCancel);

    return () => {
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerCancel, true);
      window.removeEventListener('blur', onPointerCancel);
    };
  }, [clearPreview, previewStyle]);

  React.useEffect(() => clearPreviewTimeout, [clearPreviewTimeout]);

  React.useEffect(() => {
    const isTabChange = prevActiveTab.current !== props.activeTab;
    prevActiveTab.current = props.activeTab;
    setShouldAnimate(isTabChange);
    syncIndicator();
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
  }, [clearPreview, props.activeTab, syncIndicator]);

  React.useEffect(() => {
    const container = props.containerRef.current;
    if (!container) return;
    const onResize = () => {
      setShouldAnimate(false);
      syncIndicator();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
    tabRefs.current.forEach((element) => resizeObserver.observe(element));

    return () => resizeObserver.disconnect();
  }, [props.containerRef, syncIndicator]);

  React.useEffect(() => {
    const scrollRoot = props.scrollContainerRef?.current;
    if (!scrollRoot) return;
    const onScroll = () => {
      setShouldAnimate(false);
      syncIndicator();
    };
    scrollRoot.addEventListener('scroll', onScroll, { passive: true });

    return () => scrollRoot.removeEventListener('scroll', onScroll);
  }, [props.scrollContainerRef, syncIndicator]);

  return {
    indicatorStyle: previewStyle ?? activeStyle,
    shouldAnimate,
    registerTab,
    handlePointerDown
  };
}
