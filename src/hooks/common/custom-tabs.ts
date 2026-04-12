import * as React from 'react';
import {
  getPressPreviewIndicatorPosition,
  isPointWithinRect
} from '@/utils/common/tab-indicator-preview';

interface TabIndicatorPosition {
  left: number;
  width: number;
}

interface UseTabIndicatorOptions {
  activeTab: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  pressPreviewEnabled?: boolean;
}

const POINTER_MOVE_CANCEL_THRESHOLD_PX = 10;
const POINTER_UP_COMMIT_GRACE_MS = 180;

export function useTabIndicator(options: UseTabIndicatorOptions) {
  const [activeIndicatorStyle, setActiveIndicatorStyle] =
    React.useState<TabIndicatorPosition | null>(null);
  const [previewIndicatorStyle, setPreviewIndicatorStyle] =
    React.useState<TabIndicatorPosition | null>(null);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const tabRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevActiveTab = React.useRef(options.activeTab);
  const pressedTabRef = React.useRef<string | null>(null);
  const pressedPointerRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
  } | null>(null);
  const previewCleanupTimeoutRef = React.useRef<number | null>(null);

  const registerTab = React.useCallback(
    (value: string, element: HTMLButtonElement | null) => {
      if (element) {
        tabRefs.current.set(value, element);
      } else {
        tabRefs.current.delete(value);
      }
    },
    []
  );

  const clearScheduledPreviewCleanup = React.useCallback(() => {
    if (previewCleanupTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(previewCleanupTimeoutRef.current);
    previewCleanupTimeoutRef.current = null;
  }, []);

  const clearPreview = React.useCallback(() => {
    pressedTabRef.current = null;
    pressedPointerRef.current = null;
    clearScheduledPreviewCleanup();
    setPreviewIndicatorStyle(null);
  }, [clearScheduledPreviewCleanup]);

  const measureIndicator = React.useCallback(
    (value: string): TabIndicatorPosition | null => {
      const activeButton = tabRefs.current.get(value);
      const container = options.containerRef.current;

      if (!activeButton || !container) {
        return null;
      }

      const containerRect = container.getBoundingClientRect();
      const buttonRect = activeButton.getBoundingClientRect();

      return {
        left: buttonRect.left - containerRect.left,
        width: buttonRect.width
      };
    },
    [options.containerRef]
  );

  const updateIndicator = React.useCallback(() => {
    const measuredActiveIndicator = measureIndicator(options.activeTab);

    setActiveIndicatorStyle(measuredActiveIndicator);

    if (!options.pressPreviewEnabled) {
      setPreviewIndicatorStyle(null);

      return;
    }

    const pressedTab = pressedTabRef.current;

    if (!measuredActiveIndicator || !pressedTab) {
      setPreviewIndicatorStyle(null);

      return;
    }

    const measuredPressedIndicator = measureIndicator(pressedTab);

    if (!measuredPressedIndicator) {
      setPreviewIndicatorStyle(null);

      return;
    }

    setPreviewIndicatorStyle(
      getPressPreviewIndicatorPosition({
        activePosition: measuredActiveIndicator,
        targetPosition: measuredPressedIndicator
      })
    );
  }, [measureIndicator, options.activeTab, options.pressPreviewEnabled]);

  const handlePointerDown = React.useCallback(
    (value: string, event: React.PointerEvent<HTMLButtonElement>) => {
      if (
        !options.pressPreviewEnabled ||
        event.button !== 0 ||
        value === options.activeTab
      ) {
        return;
      }

      clearScheduledPreviewCleanup();

      const activeIndicator = measureIndicator(options.activeTab);
      const pressedIndicator = measureIndicator(value);

      if (!activeIndicator || !pressedIndicator) {
        return;
      }

      pressedTabRef.current = value;
      pressedPointerRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY
      };
      setShouldAnimate(true);
      setPreviewIndicatorStyle(
        getPressPreviewIndicatorPosition({
          activePosition: activeIndicator,
          targetPosition: pressedIndicator
        })
      );
    },
    [
      clearScheduledPreviewCleanup,
      measureIndicator,
      options.activeTab,
      options.pressPreviewEnabled
    ]
  );

  React.useEffect(() => {
    if (!options.pressPreviewEnabled || !previewIndicatorStyle) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const pressedPointer = pressedPointerRef.current;

      if (!pressedPointer || event.pointerId !== pressedPointer.pointerId) {
        return;
      }

      const movedX = Math.abs(event.clientX - pressedPointer.startX);
      const movedY = Math.abs(event.clientY - pressedPointer.startY);

      if (
        movedX > POINTER_MOVE_CANCEL_THRESHOLD_PX ||
        movedY > POINTER_MOVE_CANCEL_THRESHOLD_PX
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

      const pressedElement = tabRefs.current.get(pressedTab);
      const releasedOnPressedTab =
        pressedElement &&
        isPointWithinRect(
          pressedElement.getBoundingClientRect(),
          event.clientX,
          event.clientY
        );

      if (!releasedOnPressedTab) {
        clearPreview();

        return;
      }

      previewCleanupTimeoutRef.current = window.setTimeout(() => {
        clearPreview();
      }, POINTER_UP_COMMIT_GRACE_MS);
    };

    const handlePointerCancel = () => {
      clearPreview();
    };

    window.addEventListener('pointermove', handlePointerMove, true);
    window.addEventListener('pointerup', handlePointerUp, true);
    window.addEventListener('pointercancel', handlePointerCancel, true);
    window.addEventListener('blur', handlePointerCancel);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove, true);
      window.removeEventListener('pointerup', handlePointerUp, true);
      window.removeEventListener('pointercancel', handlePointerCancel, true);
      window.removeEventListener('blur', handlePointerCancel);
    };
  }, [clearPreview, options.pressPreviewEnabled, previewIndicatorStyle]);

  React.useEffect(() => {
    return () => {
      clearScheduledPreviewCleanup();
    };
  }, [clearScheduledPreviewCleanup]);

  React.useEffect(() => {
    if (options.pressPreviewEnabled) {
      return;
    }

    clearPreview();
  }, [clearPreview, options.pressPreviewEnabled]);

  React.useEffect(() => {
    const isTabChange = prevActiveTab.current !== options.activeTab;
    prevActiveTab.current = options.activeTab;
    setShouldAnimate(isTabChange);
    updateIndicator();

    if (isTabChange) {
      clearPreview();
    }
  }, [clearPreview, options.activeTab, updateIndicator]);

  React.useEffect(() => {
    const container = options.containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      setShouldAnimate(false);
      updateIndicator();
    });

    resizeObserver.observe(container);
    tabRefs.current.forEach((element) => {
      resizeObserver.observe(element);
    });

    return () => {
      resizeObserver.disconnect();
    };
  }, [options.containerRef, updateIndicator]);

  React.useEffect(() => {
    const scrollRoot = options.scrollContainerRef?.current;
    if (!scrollRoot) {
      return;
    }

    const onScroll = () => {
      setShouldAnimate(false);
      updateIndicator();
    };

    scrollRoot.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      scrollRoot.removeEventListener('scroll', onScroll);
    };
  }, [options.scrollContainerRef, updateIndicator]);

  return {
    indicatorStyle: previewIndicatorStyle ?? activeIndicatorStyle,
    shouldAnimate,
    registerTab,
    handlePointerDown
  };
}
