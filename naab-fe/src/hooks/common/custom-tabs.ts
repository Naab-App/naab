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
  pressPreviewEnabled?: boolean;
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
      const container = props.containerRef.current;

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
    [props.containerRef]
  );

  const updateIndicator = React.useCallback(() => {
    const measuredActiveIndicator = measureIndicator(props.activeTab);

    setActiveIndicatorStyle(measuredActiveIndicator);

    if (!props.pressPreviewEnabled) {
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
  }, [measureIndicator, props.activeTab, props.pressPreviewEnabled]);

  const handlePointerDown = React.useCallback(
    (value: string, event: React.PointerEvent<HTMLButtonElement>) => {
      if (
        !props.pressPreviewEnabled ||
        event.button !== 0 ||
        value === props.activeTab
      ) {
        return;
      }

      clearScheduledPreviewCleanup();

      const activeIndicator = measureIndicator(props.activeTab);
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
      props.activeTab,
      props.pressPreviewEnabled
    ]
  );

  React.useEffect(() => {
    if (!props.pressPreviewEnabled || !previewIndicatorStyle) {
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
  }, [clearPreview, props.pressPreviewEnabled, previewIndicatorStyle]);

  React.useEffect(() => {
    return () => {
      clearScheduledPreviewCleanup();
    };
  }, [clearScheduledPreviewCleanup]);

  React.useEffect(() => {
    if (props.pressPreviewEnabled) {
      return;
    }

    clearPreview();
  }, [clearPreview, props.pressPreviewEnabled]);

  React.useEffect(() => {
    const isTabChange = prevActiveTab.current !== props.activeTab;
    prevActiveTab.current = props.activeTab;
    setShouldAnimate(isTabChange);
    updateIndicator();

    if (isTabChange) {
      clearPreview();
    }

    if (!isTabChange) {
      return;
    }

    const activeButton = tabRefs.current.get(props.activeTab);
    if (!activeButton) {
      return;
    }

    const scrollActiveTabIntoView = (): void => {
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
  }, [props.containerRef, updateIndicator]);

  React.useEffect(() => {
    const scrollRoot = props.scrollContainerRef?.current;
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
  }, [props.scrollContainerRef, updateIndicator]);

  return {
    indicatorStyle: previewIndicatorStyle ?? activeIndicatorStyle,
    shouldAnimate,
    registerTab,
    handlePointerDown
  };
}
