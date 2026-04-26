import * as React from 'react';
import { createPortal } from 'react-dom';
import { useHotkey } from '@tanstack/react-hotkeys';
import { AnimatePresence, motion } from 'motion/react';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { useDynamicPopover } from '@/components/ui/dynamic-popover/dynamic-popover-context';
import { useDirection } from '@/hooks/common/direction';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

type PanelId = string;

interface DynamicPopoverPanelProps {
  panelId: PanelId;
  children: React.ReactNode;
  className?: string;
}

export function DynamicPopoverPanel(props: DynamicPopoverPanelProps) {
  return <>{props.children}</>;
}

interface DynamicPopoverCloseProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export function DynamicPopoverClose(props: DynamicPopoverCloseProps) {
  const { close } = useDynamicPopover();
  const onClickRef = React.useRef(props.onClick);
  onClickRef.current = props.onClick;

  const handleClose = React.useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      onClickRef.current?.(e);
      if (!e.defaultPrevented) {
        close();
      }
    },
    [close]
  );

  if (props.asChild && React.isValidElement(props.children)) {
    return React.cloneElement(
      props.children as React.ReactElement<{
        onClick?: React.MouseEventHandler<HTMLButtonElement>;
      }>,
      { onClick: handleClose }
    );
  }

  const { asChild: _, children, ...buttonProps } = props;

  return (
    <button type="button" {...buttonProps} onClick={handleClose}>
      {children}
    </button>
  );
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

const REDUCED_MOTION_VARIANTS = {
  initial: { opacity: 1, x: 0, filter: 'blur(0px)' },
  animate: { opacity: 1, x: 0, filter: 'blur(0px)' },
  exit: { opacity: 1, x: 0, filter: 'blur(0px)' }
};

const CONTENT_TRANSITION = {
  duration: 0.2,
  ease: [0.4, 0, 0.2, 1] as [number, number, number, number]
};

const INSTANT_TRANSITION = {
  duration: 0
} as const;

const ENTER_Y_OFFSET = -6;

function extractPanels(
  children: React.ReactNode
): React.ReactElement<DynamicPopoverPanelProps>[] {
  return React.Children.toArray(children).filter(
    (child): child is React.ReactElement<DynamicPopoverPanelProps> =>
      React.isValidElement(child) && child.type === DynamicPopoverPanel
  );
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

interface DesktopContentInternalProps {
  props: DynamicPopoverContentProps;
}

function DynamicPopoverDesktopContent(
  internalProps: DesktopContentInternalProps
) {
  const { state, triggersRef, close } = useDynamicPopover();
  const textDirection = useDirection();
  const isRTL = textDirection === 'rtl';
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const containerRef = React.useRef<HTMLDivElement>(null);
  const activePanelRef = React.useRef<HTMLDivElement | null>(null);
  const [measuredSize, setMeasuredSize] = React.useState<{
    width: number;
    height: number;
  } | null>(null);
  const [position, setPosition] = React.useState({ left: 0, top: 0 });
  const [isLayoutReady, setIsLayoutReady] = React.useState(false);
  const hasBeenMeasured = React.useRef(false);
  const hasCompletedInitialPlacement = React.useRef(false);
  const resizeRafRef = React.useRef<number | null>(null);
  const previousActivePanelRef = React.useRef<PanelId | null>(null);
  const debugLayoutLoggedRef = React.useRef(false);

  const align = internalProps.props.align ?? 'end';
  const sideOffset = internalProps.props.sideOffset ?? 0;
  const isOpen = state.activePanel !== null;

  const updateLayout = React.useCallback(() => {
    if (!state.activePanel) {
      return;
    }

    const triggerEntry = triggersRef.current.get(state.activePanel);
    if (!triggerEntry?.ref.current) {
      return;
    }

    const panelElement = activePanelRef.current;
    if (!panelElement) {
      return;
    }

    const nextWidth = Math.ceil(
      Math.max(
        panelElement.getBoundingClientRect().width,
        panelElement.scrollWidth
      )
    );
    const nextHeight = Math.ceil(
      Math.max(
        panelElement.getBoundingClientRect().height,
        panelElement.scrollHeight
      )
    );

    if (nextWidth <= 0 || nextHeight <= 0) {
      return;
    }

    const triggerRect = triggerEntry.ref.current.getBoundingClientRect();
    const nextPosition = calculatePosition(
      triggerRect,
      nextWidth,
      align,
      sideOffset,
      isRTL
    );

    if (!isLayoutReady && !debugLayoutLoggedRef.current) {
      debugLayoutLoggedRef.current = true;
      // #region agent log
      fetch(
        'http://127.0.0.1:7450/ingest/32576d7a-ca2c-4357-a057-aded79a6345c',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Debug-Session-Id': '2ad89a'
          },
          body: JSON.stringify({
            sessionId: '2ad89a',
            runId: 'initial',
            hypothesisId: 'H2,H3',
            location:
              'src/components/ui/dynamic-popover/dynamic-popover-content.tsx:216',
            message: 'dynamic popover first layout measured',
            data: {
              activePanel: state.activePanel,
              width: nextWidth,
              height: nextHeight,
              left: nextPosition.left,
              top: nextPosition.top,
              performanceNow:
                typeof performance !== 'undefined'
                  ? Math.round(performance.now())
                  : null
            },
            timestamp: Date.now()
          })
        }
      ).catch(() => {});
      // #endregion
    }

    setMeasuredSize((previous) => {
      if (
        previous &&
        previous.width === nextWidth &&
        previous.height === nextHeight
      ) {
        return previous;
      }

      return {
        width: nextWidth,
        height: nextHeight
      };
    });
    setPosition((previous) => {
      if (
        previous.left === nextPosition.left &&
        previous.top === nextPosition.top
      ) {
        return previous;
      }

      return nextPosition;
    });
    if (!isLayoutReady) {
      setIsLayoutReady(true);
      requestAnimationFrame(() => {
        hasCompletedInitialPlacement.current = true;
      });
    }
    hasBeenMeasured.current = true;
  }, [state.activePanel, triggersRef, align, sideOffset, isRTL, isLayoutReady]);

  const scheduleLayoutUpdate = React.useCallback(() => {
    if (!state.activePanel) {
      return;
    }

    const panelElement = activePanelRef.current;
    if (!panelElement) {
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
      activePanelRef.current = node;
      if (node && state.activePanel) {
        updateLayout();
      }
    },
    [state.activePanel, updateLayout]
  );

  React.useEffect(() => {
    const previousPanel = previousActivePanelRef.current;
    const currentPanel = state.activePanel;

    if (!currentPanel) {
      setIsLayoutReady(false);
      setMeasuredSize(null);
      setPosition({ left: 0, top: 0 });
      hasBeenMeasured.current = false;
      hasCompletedInitialPlacement.current = false;
      debugLayoutLoggedRef.current = false;
      activePanelRef.current = null;
      if (resizeRafRef.current !== null) {
        window.cancelAnimationFrame(resizeRafRef.current);
        resizeRafRef.current = null;
      }
    } else if (!previousPanel) {
      setIsLayoutReady(false);
      debugLayoutLoggedRef.current = false;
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

    const observer = new ResizeObserver(() => {
      scheduleLayoutUpdate();
    });

    observer.observe(panelElement);

    return () => {
      observer.disconnect();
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
      enabled: !!state.activePanel,
      preventDefault: true,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  React.useEffect(() => {
    if (!state.activePanel) return;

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
          (node.closest('[data-slot^="context-menu-"]') !== null ||
            node.closest('[data-dms-floating-overlay]') !== null)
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
  }, [state.activePanel, close, triggersRef]);

  const panels = extractPanels(internalProps.props.children);
  const activePanelElement = panels.find(
    (p) => p.props.panelId === state.activePanel
  );

  const shouldAnimateSize = hasBeenMeasured.current && measuredSize !== null;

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
            opacity: reduceMotion ? 1 : 0,
            y: reduceMotion ? 0 : ENTER_Y_OFFSET,
            left: position.left,
            top: position.top
          }}
          animate={{
            opacity: isLayoutReady ? 1 : 0,
            y: isLayoutReady ? 0 : ENTER_Y_OFFSET,
            left: position.left,
            top: position.top,
            ...(shouldAnimateSize
              ? { width: measuredSize.width, height: measuredSize.height }
              : {})
          }}
          exit={{
            opacity: reduceMotion ? 1 : 0,
            y: 0
          }}
          transition={{
            opacity: reduceMotion
              ? INSTANT_TRANSITION
              : { duration: 0.18, ease: CONTENT_TRANSITION.ease },
            y: reduceMotion
              ? INSTANT_TRANSITION
              : { duration: 0.18, ease: CONTENT_TRANSITION.ease },
            left: hasCompletedInitialPlacement.current
              ? CONTENT_TRANSITION
              : INSTANT_TRANSITION,
            top: hasCompletedInitialPlacement.current
              ? CONTENT_TRANSITION
              : INSTANT_TRANSITION,
            width: hasCompletedInitialPlacement.current
              ? CONTENT_TRANSITION
              : INSTANT_TRANSITION,
            height: hasCompletedInitialPlacement.current
              ? CONTENT_TRANSITION
              : INSTANT_TRANSITION
          }}
          style={{
            ...(!shouldAnimateSize ? { width: 'auto', height: 'auto' } : {}),
            ...(!isLayoutReady
              ? { pointerEvents: 'none' as const }
              : { pointerEvents: 'auto' })
          }}
        >
          <div className="relative">
            <AnimatePresence
              mode="popLayout"
              initial={false}
              custom={state.direction}
            >
              <motion.div
                key={state.activePanel}
                ref={activePanelCallbackRef}
                custom={state.direction}
                className={activePanelElement.props.className}
                variants={
                  reduceMotion ? REDUCED_MOTION_VARIANTS : CONTENT_VARIANTS
                }
                initial="initial"
                animate="animate"
                exit="exit"
                transition={
                  reduceMotion ? INSTANT_TRANSITION : CONTENT_TRANSITION
                }
              >
                {activePanelElement.props.children}
              </motion.div>
            </AnimatePresence>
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

  const [stashedPanelId, setStashedPanelId] = React.useState<string | null>(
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
  const panelElementToRender = panels.find(
    (p) => p.props.panelId === panelIdToRender
  );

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
        className="w-full max-w-none p-0"
      >
        {panelElementToRender?.props.children}
      </DrawerContent>
    </Drawer>
  );
}
