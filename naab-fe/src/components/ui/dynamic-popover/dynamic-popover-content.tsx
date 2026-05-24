import * as React from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useHotkey } from '@tanstack/react-hotkeys';
import { AnimatePresence, motion } from 'motion/react';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import {
  type PanelId,
  resolveDynamicPopoverIsLayerVisible,
  useDynamicPopover
} from '@/components/ui/dynamic-popover/dynamic-popover-context';
import { useDirection } from '@/hooks/common/direction';
import { cn } from '@/utils/common/cn';

interface DynamicPopoverPanelProps {
  panelId: PanelId;
  children: React.ReactNode;
  className?: string;
}

export function DynamicPopoverPanel(props: DynamicPopoverPanelProps) {
  return <>{props.children}</>;
}

interface DynamicPopoverContentProps {
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  className?: string;
}

export function DynamicPopoverContent(props: DynamicPopoverContentProps) {
  const context = useDynamicPopover();

  if (context.isMobile) {
    return <DynamicPopoverMobileContent props={props} />;
  }

  return <DynamicPopoverDesktopContent props={props} />;
}

const CONTENT_VARIANTS = {
  initial: (direction: number) => ({
    opacity: 0,
    x: direction === 0 ? 0 : direction * 50,
    filter: direction === 0 ? 'blur(0px)' : 'blur(4px)'
  }),
  animate: {
    opacity: 1,
    x: 0,
    filter: 'blur(0px)'
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction === 0 ? 0 : direction * -50,
    filter: direction === 0 ? 'blur(0px)' : 'blur(4px)'
  })
};

const CONTENT_TRANSITION = {
  duration: 0.2,
  ease: [0.4, 0, 0.2, 1] as [number, number, number, number]
};

const INSTANT_TRANSITION = {
  duration: 0
} as const;

const ENTER_Y_OFFSET = -6;
const FLOATING_LAYER_IGNORE_SELECTOR = [
  '[data-slot^="context-menu-"]',
  '[data-dms-floating-overlay]',
  '[data-slot="dialog-content"]',
  '[data-slot="dialog-floating-layer"]',
  '[data-slot="dialog-overlay"]',
  '[data-slot="menu-positioner"]',
  '[data-slot="select-content"]',
  '[data-slot="select-content-mobile"]'
].join(',');

function extractPanels(
  children: React.ReactNode
): React.ReactElement<DynamicPopoverPanelProps>[] {
  return React.Children.toArray(children).filter(
    (child): child is React.ReactElement<DynamicPopoverPanelProps> =>
      React.isValidElement(child) && child.type === DynamicPopoverPanel
  );
}

function findPanel(
  panels: React.ReactElement<DynamicPopoverPanelProps>[],
  panelId: PanelId | null
): React.ReactElement<DynamicPopoverPanelProps> | undefined {
  if (!panelId) {
    return undefined;
  }

  return panels.find((panel) => panel.props.panelId === panelId);
}

function calculatePosition(
  triggerRect: DOMRect,
  contentWidth: number,
  align: 'start' | 'center' | 'end',
  sideOffset: number,
  isRTL: boolean
): { left: number; top: number } {
  let left: number;

  if (align === 'end') {
    left = isRTL ? triggerRect.left : triggerRect.right - contentWidth;
  } else if (align === 'start') {
    left = isRTL ? triggerRect.right - contentWidth : triggerRect.left;
  } else {
    left = triggerRect.left + triggerRect.width / 2 - contentWidth / 2;
  }

  left = Math.max(8, Math.min(left, window.innerWidth - contentWidth - 8));

  return { left, top: triggerRect.bottom + sideOffset };
}

function measurePanelSize(panelElement: HTMLDivElement): {
  width: number;
  height: number;
} {
  const rect = panelElement.getBoundingClientRect();

  return {
    width: Math.ceil(Math.max(rect.width, panelElement.scrollWidth)),
    height: Math.ceil(Math.max(rect.height, panelElement.scrollHeight))
  };
}

interface PanelLayout {
  width: number;
  height: number;
  left: number;
  top: number;
}

interface MeasuredPanelLayout extends PanelLayout {
  panelId: PanelId;
}

interface ExitingPanelSnapshot {
  key: string;
  panelId: PanelId;
  direction: number;
  className?: string;
  children: React.ReactNode;
}

function resolveActivePanelLayout(params: {
  activePanel: PanelId | null;
  previousPanel: PanelId | null;
  measuredLayout: MeasuredPanelLayout | null;
  layoutCache: Map<PanelId, PanelLayout>;
}): MeasuredPanelLayout | null {
  const { activePanel, previousPanel, measuredLayout, layoutCache } = params;

  if (!activePanel) {
    return null;
  }

  if (measuredLayout?.panelId === activePanel) {
    return measuredLayout;
  }

  const cachedActiveLayout = layoutCache.get(activePanel);
  if (cachedActiveLayout) {
    return { panelId: activePanel, ...cachedActiveLayout };
  }

  if (previousPanel !== null && previousPanel !== activePanel) {
    const cachedPreviousLayout = layoutCache.get(previousPanel);
    if (cachedPreviousLayout) {
      return { panelId: activePanel, ...cachedPreviousLayout };
    }
  }

  return null;
}

interface DesktopContentInternalProps {
  props: DynamicPopoverContentProps;
}

function DynamicPopoverDesktopContent(
  internalProps: DesktopContentInternalProps
) {
  const { state, triggersRef, close } = useDynamicPopover();
  const textDirection = useDirection();
  const isRTL = textDirection === 'rtl';
  const containerRef = React.useRef<HTMLDivElement>(null);
  const activePanelRef = React.useRef<HTMLDivElement | null>(null);
  const activePanelIdRef = React.useRef<PanelId | null>(null);
  const panelSnapshotsRef = React.useRef<
    Map<PanelId, React.ReactElement<DynamicPopoverPanelProps>>
  >(new Map());
  const panelLayoutCacheRef = React.useRef<Map<PanelId, PanelLayout>>(
    new Map()
  );
  const [exitingPanel, setExitingPanel] =
    React.useState<ExitingPanelSnapshot | null>(null);
  const [panelEnterKey, setPanelEnterKey] = React.useState(0);
  const [isMeasuringEnter, setIsMeasuringEnter] = React.useState(false);
  const [measuredLayout, setMeasuredLayout] =
    React.useState<MeasuredPanelLayout | null>(null);
  const [isLayoutReady, setIsLayoutReady] = React.useState(false);
  const hasBeenMeasured = React.useRef(false);
  const hasCompletedInitialPlacement = React.useRef(false);
  const resizeRafRef = React.useRef<number | null>(null);
  const previousActivePanelRef = React.useRef<PanelId | null>(null);
  const containerLayoutTransitionRef = React.useRef<{
    from: PanelId;
    to: PanelId;
  } | null>(null);

  const align = internalProps.props.align ?? 'end';
  const sideOffset = internalProps.props.sideOffset ?? 0;
  const isOpen = resolveDynamicPopoverIsLayerVisible(state);
  const panels = extractPanels(internalProps.props.children);
  const activePanelElement = findPanel(panels, state.activePanel);
  const activePanelElementRef = React.useRef(activePanelElement);
  activePanelElementRef.current = activePanelElement;

  if (state.activePanel && activePanelElement) {
    panelSnapshotsRef.current.set(state.activePanel, activePanelElement);
  }

  const updateLayout = React.useCallback(() => {
    if (!state.activePanel) {
      return;
    }

    const activePanel = state.activePanel;

    if (activePanelIdRef.current !== activePanel) {
      return;
    }

    const triggerEntry = triggersRef.current.get(activePanel);
    if (!triggerEntry?.ref.current) {
      return;
    }

    const panelElement = activePanelRef.current;
    if (!panelElement) {
      return;
    }

    const nextSize = measurePanelSize(panelElement);
    if (nextSize.width <= 0 || nextSize.height <= 0) {
      return;
    }

    const triggerRect = triggerEntry.ref.current.getBoundingClientRect();
    const nextPosition = calculatePosition(
      triggerRect,
      nextSize.width,
      align,
      sideOffset,
      isRTL
    );

    const nextLayout: MeasuredPanelLayout = {
      panelId: activePanel,
      width: nextSize.width,
      height: nextSize.height,
      left: nextPosition.left,
      top: nextPosition.top
    };

    panelLayoutCacheRef.current.set(activePanel, {
      width: nextLayout.width,
      height: nextLayout.height,
      left: nextLayout.left,
      top: nextLayout.top
    });

    setMeasuredLayout((previous) => {
      if (
        previous &&
        previous.panelId === nextLayout.panelId &&
        previous.width === nextLayout.width &&
        previous.height === nextLayout.height &&
        previous.left === nextLayout.left &&
        previous.top === nextLayout.top
      ) {
        return previous;
      }

      return nextLayout;
    });
    setIsMeasuringEnter(false);
    if (!isLayoutReady) {
      setIsLayoutReady(true);
      requestAnimationFrame(() => {
        hasCompletedInitialPlacement.current = true;
      });
    }
    hasBeenMeasured.current = true;
  }, [state.activePanel, triggersRef, align, sideOffset, isRTL, isLayoutReady]);

  const scheduleLayoutUpdate = React.useCallback(() => {
    if (!state.activePanel || activePanelIdRef.current !== state.activePanel) {
      return;
    }

    if (!activePanelRef.current) {
      return;
    }

    if (resizeRafRef.current !== null) {
      window.cancelAnimationFrame(resizeRafRef.current);
    }

    resizeRafRef.current = window.requestAnimationFrame(() => {
      resizeRafRef.current = null;
      updateLayout();
    });
  }, [state.activePanel, updateLayout]);

  const activePanelCallbackRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      const panelId = state.activePanel;

      if (node && panelId) {
        activePanelIdRef.current = panelId;
        activePanelRef.current = node;
        updateLayout();

        return;
      }

      if (panelId && activePanelIdRef.current === panelId) {
        activePanelIdRef.current = null;
        activePanelRef.current = null;
      }
    },
    [state.activePanel, updateLayout]
  );

  React.useLayoutEffect(() => {
    const currentPanel = state.activePanel;
    const currentPanelElement = activePanelElementRef.current;

    if (!currentPanel || !currentPanelElement) {
      setExitingPanel(null);
      setIsMeasuringEnter(false);

      return;
    }

    const previousPanel = state.previousPanel;
    if (previousPanel && previousPanel !== currentPanel) {
      const snapshot = panelSnapshotsRef.current.get(previousPanel);
      if (snapshot) {
        setExitingPanel({
          key: previousPanel,
          panelId: previousPanel,
          direction: state.direction,
          className: snapshot.props.className,
          children: snapshot.props.children
        });
      } else {
        setExitingPanel(null);
      }
    }

    setIsMeasuringEnter(
      previousPanel !== null &&
        previousPanel !== currentPanel &&
        !panelLayoutCacheRef.current.has(currentPanel)
    );
    setPanelEnterKey((previousKey) => previousKey + 1);
  }, [state.activePanel, state.direction, state.previousPanel]);

  React.useEffect(() => {
    const previousPanel = previousActivePanelRef.current;
    const currentPanel = state.activePanel;

    if (!currentPanel) {
      setIsLayoutReady(false);
      setMeasuredLayout(null);
      panelLayoutCacheRef.current.clear();
      hasBeenMeasured.current = false;
      hasCompletedInitialPlacement.current = false;
      activePanelIdRef.current = null;
      activePanelRef.current = null;
      if (resizeRafRef.current !== null) {
        window.cancelAnimationFrame(resizeRafRef.current);
        resizeRafRef.current = null;
      }
    } else if (!previousPanel) {
      setIsLayoutReady(false);
    }

    previousActivePanelRef.current = currentPanel;
  }, [state.activePanel]);

  React.useEffect(() => {
    if (!isOpen) {
      if (resizeRafRef.current !== null) {
        window.cancelAnimationFrame(resizeRafRef.current);
        resizeRafRef.current = null;
      }

      return;
    }

    const panelElement = activePanelRef.current;
    if (!panelElement) {
      return;
    }

    scheduleLayoutUpdate();

    const resizeObserver = new ResizeObserver(() => {
      scheduleLayoutUpdate();
    });
    const mutationObserver = new MutationObserver(() => {
      scheduleLayoutUpdate();
    });

    resizeObserver.observe(panelElement);
    mutationObserver.observe(panelElement, {
      childList: true,
      characterData: true,
      subtree: true
    });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      if (resizeRafRef.current !== null) {
        window.cancelAnimationFrame(resizeRafRef.current);
        resizeRafRef.current = null;
      }
    };
  }, [isOpen, scheduleLayoutUpdate]);

  React.useEffect(() => {
    if (!state.activePanel) {
      return;
    }

    window.addEventListener('resize', scheduleLayoutUpdate);
    window.addEventListener('scroll', scheduleLayoutUpdate, true);

    return () => {
      window.removeEventListener('resize', scheduleLayoutUpdate);
      window.removeEventListener('scroll', scheduleLayoutUpdate, true);
    };
  }, [state.activePanel, scheduleLayoutUpdate]);

  useHotkey(
    'Escape',
    () => {
      close();
    },
    {
      enabled: resolveDynamicPopoverIsLayerVisible(state),
      preventDefault: true,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      for (const node of e.composedPath()) {
        if (!(node instanceof Node)) {
          continue;
        }

        if (containerRef.current?.contains(node)) {
          return;
        }

        for (const entry of triggersRef.current.values()) {
          if (entry.ref.current?.contains(node)) {
            return;
          }
        }

        if (
          node instanceof Element &&
          node.closest(FLOATING_LAYER_IGNORE_SELECTOR) !== null
        ) {
          return;
        }
      }

      close();
    };

    const timer = setTimeout(() => {
      document.addEventListener('pointerdown', handlePointerDown);
    }, 0);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen, close, triggersRef]);

  const activeLayout = resolveActivePanelLayout({
    activePanel: state.activePanel,
    previousPanel: state.previousPanel,
    measuredLayout,
    layoutCache: panelLayoutCacheRef.current
  });
  const layoutLeft = activeLayout?.left ?? 0;
  const layoutTop = activeLayout?.top ?? 0;
  const switchingFromPanel = previousActivePanelRef.current;
  const isStartingPanelSwitch =
    state.activePanel !== null &&
    switchingFromPanel !== null &&
    switchingFromPanel !== state.activePanel;

  if (!state.activePanel) {
    containerLayoutTransitionRef.current = null;
  } else if (isStartingPanelSwitch) {
    containerLayoutTransitionRef.current = {
      from: switchingFromPanel,
      to: state.activePanel
    };
  }

  const shouldAnimateSize =
    hasBeenMeasured.current &&
    activeLayout !== null &&
    activeLayout.panelId === state.activePanel;
  const shouldAnimateContainerLayout =
    shouldAnimateSize &&
    hasCompletedInitialPlacement.current &&
    containerLayoutTransitionRef.current?.to === state.activePanel;
  const containerLayoutTransitionConfig = shouldAnimateContainerLayout
    ? CONTENT_TRANSITION
    : INSTANT_TRANSITION;

  return createPortal(
    <AnimatePresence>
      {state.activePanel && activePanelElement && (
        <motion.div
          ref={containerRef}
          key="dynamic-popover-container"
          data-dms-floating-overlay=""
          className={cn(
            'fixed z-[60] box-content overflow-hidden rounded-xl border border-border-default bg-background-base shadow-lg',
            internalProps.props.className
          )}
          initial={{
            opacity: 0,
            y: ENTER_Y_OFFSET,
            left: layoutLeft,
            top: layoutTop
          }}
          animate={{
            opacity: isLayoutReady && !state.isTemporarilyHidden ? 1 : 0,
            y: isLayoutReady ? 0 : ENTER_Y_OFFSET,
            left: layoutLeft,
            top: layoutTop,
            ...(shouldAnimateSize
              ? { width: activeLayout.width, height: activeLayout.height }
              : {})
          }}
          exit={{
            opacity: 0,
            y: 0
          }}
          transition={{
            opacity: { duration: 0.18, ease: CONTENT_TRANSITION.ease },
            y: { duration: 0.18, ease: CONTENT_TRANSITION.ease },
            left: containerLayoutTransitionConfig,
            top: containerLayoutTransitionConfig,
            width: containerLayoutTransitionConfig,
            height: containerLayoutTransitionConfig
          }}
          style={{
            ...(!shouldAnimateSize ? { width: 'auto', height: 'auto' } : {}),
            ...(!isLayoutReady || state.isTemporarilyHidden
              ? { pointerEvents: 'none' as const }
              : { pointerEvents: 'auto' })
          }}
          onAnimationComplete={() => {
            if (
              containerLayoutTransitionRef.current?.to === state.activePanel
            ) {
              containerLayoutTransitionRef.current = null;
            }
          }}
        >
          <div className="relative">
            {exitingPanel && (
              <motion.div
                key={exitingPanel.key}
                custom={exitingPanel.direction}
                className={cn(
                  exitingPanel.className,
                  'absolute inset-x-0 top-0'
                )}
                variants={CONTENT_VARIANTS}
                initial={false}
                animate="exit"
                transition={CONTENT_TRANSITION}
                onAnimationComplete={() => {
                  setExitingPanel((current) =>
                    current?.key === exitingPanel.key ? null : current
                  );
                }}
              >
                {exitingPanel.children}
              </motion.div>
            )}
            <motion.div
              key={`${state.activePanel}:${panelEnterKey}`}
              ref={activePanelCallbackRef}
              custom={state.direction}
              className={cn(
                activePanelElement.props.className,
                isMeasuringEnter && 'pointer-events-none'
              )}
              variants={CONTENT_VARIANTS}
              initial={isMeasuringEnter ? false : 'initial'}
              animate={isMeasuringEnter ? 'initial' : 'animate'}
              transition={
                isMeasuringEnter ? INSTANT_TRANSITION : CONTENT_TRANSITION
              }
            >
              {activePanelElement.props.children}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

interface MobileContentInternalProps {
  props: DynamicPopoverContentProps;
}

function DynamicPopoverMobileContent(
  internalProps: MobileContentInternalProps
) {
  const { state, close } = useDynamicPopover();
  const { t } = useTranslation();
  const [stashedPanelId, setStashedPanelId] = React.useState<PanelId | null>(
    null
  );
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  React.useLayoutEffect(() => {
    if (state.activePanel !== null) {
      setStashedPanelId(state.activePanel);
      setDrawerOpen(true);
    } else {
      setDrawerOpen(false);
    }
  }, [state.activePanel]);

  const handleAnimationEnd = React.useCallback((openAtEnd: boolean) => {
    if (!openAtEnd) {
      setStashedPanelId(null);
    }
  }, []);

  const panels = extractPanels(internalProps.props.children);
  const panelIdToRender = state.activePanel ?? stashedPanelId;
  const panelElementToRender = findPanel(panels, panelIdToRender);

  return (
    <Drawer
      open={drawerOpen}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      onAnimationEnd={handleAnimationEnd}
    >
      <DrawerContent
        side="bottom"
        fitContent
        showCloseButton={false}
        accessibilityTitle={t('common.drawerAccessibility.dynamicPopoverTitle')}
        accessibilityDescription={t(
          'common.drawerAccessibility.dynamicPopoverDescription'
        )}
        className={cn(
          'w-full max-w-none p-0',
          state.isTemporarilyHidden && 'pointer-events-none opacity-0'
        )}
      >
        {panelElementToRender?.props.children}
      </DrawerContent>
    </Drawer>
  );
}
