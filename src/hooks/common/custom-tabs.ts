import * as React from 'react';

interface TabIndicatorPosition {
  left: number;
  width: number;
}

interface UseTabIndicatorOptions {
  activeTab: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export function useTabIndicator(options: UseTabIndicatorOptions) {
  const [indicatorStyle, setIndicatorStyle] =
    React.useState<TabIndicatorPosition | null>(null);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const tabRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevActiveTab = React.useRef(options.activeTab);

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

  const updateIndicator = React.useCallback(() => {
    const activeButton = tabRefs.current.get(options.activeTab);
    const container = options.containerRef.current;

    if (!activeButton || !container) {
      setIndicatorStyle(null);

      return;
    }

    const containerRect = container.getBoundingClientRect();
    const buttonRect = activeButton.getBoundingClientRect();

    setIndicatorStyle({
      left: buttonRect.left - containerRect.left,
      width: buttonRect.width
    });
  }, [options.activeTab, options.containerRef]);

  React.useEffect(() => {
    const isTabChange = prevActiveTab.current !== options.activeTab;
    prevActiveTab.current = options.activeTab;
    setShouldAnimate(isTabChange);
    updateIndicator();
  }, [options.activeTab, updateIndicator]);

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

  return {
    indicatorStyle,
    shouldAnimate,
    registerTab
  };
}
