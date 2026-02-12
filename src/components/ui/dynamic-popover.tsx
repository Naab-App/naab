import * as React from 'react';
import { createPortal } from 'react-dom';

import { AnimatePresence, motion } from 'motion/react';

import { Sheet, SheetContent } from '@/components/ui/sheet';
import { useBreakpoint, useDirection } from '@/hooks/common';
import { cn } from '@/utils/common';

type PanelId = string;

interface TriggerEntry {
  ref: React.RefObject<HTMLElement | null>;
  index: number;
}

interface DynamicPopoverState {
  activePanel: PanelId | null;
  previousPanel: PanelId | null;
  direction: number;
}

type DynamicPopoverAction =
  | { type: 'OPEN'; panelId: PanelId; direction: number }
  | { type: 'CLOSE' }
  | { type: 'TOGGLE'; panelId: PanelId; direction: number };

interface DynamicPopoverContextValue {
  state: DynamicPopoverState;
  triggersRef: React.RefObject<Map<PanelId, TriggerEntry>>;
  open: (panelId: PanelId) => void;
  close: () => void;
  toggle: (panelId: PanelId) => void;
  registerTrigger: (
    panelId: PanelId,
    ref: React.RefObject<HTMLElement | null>,
    index: number
  ) => void;
  unregisterTrigger: (panelId: PanelId) => void;
  isMobile: boolean;
}

const DynamicPopoverContext =
  React.createContext<DynamicPopoverContextValue | null>(null);

function useDynamicPopover() {
  const context = React.useContext(DynamicPopoverContext);
  if (!context) {
    throw new Error('useDynamicPopover must be used within DynamicPopover');
  }
  return context;
}

function reducer(
  state: DynamicPopoverState,
  action: DynamicPopoverAction
): DynamicPopoverState {
  switch (action.type) {
    case 'OPEN':
      return {
        activePanel: action.panelId,
        previousPanel: state.activePanel,
        direction: action.direction
      };
    case 'CLOSE':
      return {
        activePanel: null,
        previousPanel: state.activePanel,
        direction: state.direction
      };
    case 'TOGGLE':
      if (state.activePanel === action.panelId) {
        return {
          activePanel: null,
          previousPanel: state.activePanel,
          direction: state.direction
        };
      }
      return {
        activePanel: action.panelId,
        previousPanel: state.activePanel,
        direction: action.direction
      };
    default:
      return state;
  }
}

function getAnimationDirection(
  triggers: Map<PanelId, TriggerEntry>,
  from: PanelId | null,
  to: PanelId,
  isRTL: boolean
): number {
  if (!from) return 0;
  const fromEntry = triggers.get(from);
  const toEntry = triggers.get(to);
  if (!fromEntry || !toEntry) return 1;
  const rawDir = toEntry.index > fromEntry.index ? 1 : -1;
  return isRTL ? -rawDir : rawDir;
}

interface DynamicPopoverProps {
  children: React.ReactNode;
  onPanelChange?: (panelId: PanelId | null) => void;
}

function DynamicPopover(props: DynamicPopoverProps) {
  const { isMobile } = useBreakpoint();
  const textDirection = useDirection();
  const isRTL = textDirection === 'rtl';

  const [state, dispatch] = React.useReducer(reducer, {
    activePanel: null,
    previousPanel: null,
    direction: 0
  });

  const triggersRef = React.useRef<Map<PanelId, TriggerEntry>>(new Map());
  const stateRef = React.useRef(state);
  stateRef.current = state;

  const onPanelChangeRef = React.useRef(props.onPanelChange);
  onPanelChangeRef.current = props.onPanelChange;

  const open = React.useCallback(
    (panelId: PanelId) => {
      const dir = getAnimationDirection(
        triggersRef.current,
        stateRef.current.activePanel,
        panelId,
        isRTL
      );
      dispatch({ type: 'OPEN', panelId, direction: dir });
      onPanelChangeRef.current?.(panelId);
    },
    [isRTL]
  );

  const close = React.useCallback(() => {
    dispatch({ type: 'CLOSE' });
    onPanelChangeRef.current?.(null);
  }, []);

  const toggle = React.useCallback(
    (panelId: PanelId) => {
      if (stateRef.current.activePanel === panelId) {
        close();
      } else {
        open(panelId);
      }
    },
    [open, close]
  );

  const registerTrigger = React.useCallback(
    (
      panelId: PanelId,
      ref: React.RefObject<HTMLElement | null>,
      index: number
    ) => {
      triggersRef.current.set(panelId, { ref, index });
    },
    []
  );

  const unregisterTrigger = React.useCallback((panelId: PanelId) => {
    triggersRef.current.delete(panelId);
  }, []);

  const contextValue = React.useMemo<DynamicPopoverContextValue>(
    () => ({
      state,
      triggersRef,
      open,
      close,
      toggle,
      registerTrigger,
      unregisterTrigger,
      isMobile
    }),
    [state, open, close, toggle, registerTrigger, unregisterTrigger, isMobile]
  );

  return (
    <DynamicPopoverContext.Provider value={contextValue}>
      {props.children}
    </DynamicPopoverContext.Provider>
  );
}

interface UseDynamicPopoverTriggerResult {
  ref: React.RefObject<HTMLElement | null>;
  isActive: boolean;
  toggle: () => void;
  triggerProps: {
    'data-state': 'open' | 'closed';
    'aria-expanded': boolean;
    'aria-haspopup': 'dialog';
  };
}

function useDynamicPopoverTrigger(
  panelId: PanelId,
  index: number
): UseDynamicPopoverTriggerResult {
  const { registerTrigger, unregisterTrigger, toggle: contextToggle, state } =
    useDynamicPopover();
  const ref = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    registerTrigger(panelId, ref, index);
    return () => unregisterTrigger(panelId);
  }, [panelId, index, registerTrigger, unregisterTrigger]);

  const isActive = state.activePanel === panelId;

  const toggle = React.useCallback(() => {
    contextToggle(panelId);
  }, [contextToggle, panelId]);

  const triggerProps = React.useMemo(
    () => ({
      'data-state': (isActive ? 'open' : 'closed') as 'open' | 'closed',
      'aria-expanded': isActive,
      'aria-haspopup': 'dialog' as const
    }),
    [isActive]
  );

  return { ref, isActive, toggle, triggerProps };
}

interface DynamicPopoverPanelProps {
  panelId: PanelId;
  children: React.ReactNode;
  className?: string;
}

function DynamicPopoverPanel(props: DynamicPopoverPanelProps) {
  return <>{props.children}</>;
}

interface DynamicPopoverCloseProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

function DynamicPopoverClose(props: DynamicPopoverCloseProps) {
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

function DynamicPopoverContent(props: DynamicPopoverContentProps) {
  const context = useDynamicPopover();

  if (context.isMobile) {
    return <DynamicPopoverMobileContent props={props} />;
  }

  return <DynamicPopoverDesktopContent props={props} />;
}

const SPRING_CONFIG = {
  type: 'spring' as const,
  stiffness: 500,
  damping: 35,
  mass: 0.8
};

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

function DynamicPopoverDesktopContent(internalProps: DesktopContentInternalProps) {
  const { state, triggersRef, close } = useDynamicPopover();
  const textDirection = useDirection();
  const isRTL = textDirection === 'rtl';

  const containerRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [measuredSize, setMeasuredSize] = React.useState<{
    width: number;
    height: number;
  } | null>(null);
  const [position, setPosition] = React.useState({ left: 0, top: 0 });
  const hasBeenMeasured = React.useRef(false);

  const align = internalProps.props.align ?? 'end';
  const sideOffset = internalProps.props.sideOffset ?? 0;

  React.useEffect(() => {
    if (!state.activePanel) return;
    const el = contentRef.current;
    if (!el) return;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry.borderBoxSize?.[0]) return;
      const { inlineSize, blockSize } = entry.borderBoxSize[0];
      if (inlineSize > 0 && blockSize > 0) {
        setMeasuredSize({
          width: Math.ceil(inlineSize),
          height: Math.ceil(blockSize)
        });
        hasBeenMeasured.current = true;
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [state.activePanel]);

  const updatePosition = React.useCallback(() => {
    if (!state.activePanel) return;
    const triggerEntry = triggersRef.current.get(state.activePanel);
    if (!triggerEntry?.ref.current) return;

    const triggerRect = triggerEntry.ref.current.getBoundingClientRect();
    const contentWidth = measuredSize?.width ?? 0;

    setPosition(
      calculatePosition(triggerRect, contentWidth, align, sideOffset, isRTL)
    );
  }, [state.activePanel, measuredSize, align, sideOffset, isRTL, triggersRef]);

  React.useLayoutEffect(() => {
    updatePosition();
  }, [updatePosition]);

  React.useEffect(() => {
    if (!state.activePanel) return;

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [state.activePanel, updatePosition]);

  React.useEffect(() => {
    if (!state.activePanel) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [state.activePanel, close]);

  React.useEffect(() => {
    if (!state.activePanel) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;

      if (containerRef.current?.contains(target)) return;

      for (const entry of triggersRef.current.values()) {
        if (entry.ref.current?.contains(target)) return;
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
          className={cn(
            'fixed z-50 overflow-hidden rounded-xl border border-border-default bg-background-base shadow-lg',
            internalProps.props.className
          )}
          initial={{
            opacity: 0,
            scale: 0.96,
            y: -4,
            left: position.left,
            top: position.top
          }}
          animate={{
            opacity: 1,
            scale: 1,
            y: 0,
            left: position.left,
            top: position.top,
            ...(shouldAnimateSize
              ? { width: measuredSize.width, height: measuredSize.height }
              : {})
          }}
          exit={{
            opacity: 0,
            scale: 0.96,
            y: -4
          }}
          transition={{
            ...SPRING_CONFIG,
            opacity: { duration: 0.15 },
            scale: { duration: 0.15 },
            y: { type: 'tween', duration: 0.15 }
          }}
          style={
            !shouldAnimateSize
              ? { width: 'auto', height: 'auto' }
              : undefined
          }
        >
          <div ref={contentRef} className="relative">
            <AnimatePresence
              mode="popLayout"
              initial={false}
              custom={state.direction}
            >
              <motion.div
                key={state.activePanel}
                custom={state.direction}
                className={activePanelElement.props.className}
                variants={CONTENT_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={CONTENT_TRANSITION}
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

function DynamicPopoverMobileContent(internalProps: MobileContentInternalProps) {
  const { state, close } = useDynamicPopover();

  const panels = extractPanels(internalProps.props.children);
  const activePanelElement = panels.find(
    (p) => p.props.panelId === state.activePanel
  );

  return (
    <Sheet
      modal={false}
      open={state.activePanel !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <SheetContent
        side="bottom"
        className={cn(
          'max-h-[85dvh] overflow-y-auto p-0',
          activePanelElement?.props.className
        )}
        showCloseButton={false}
      >
        {activePanelElement?.props.children}
      </SheetContent>
    </Sheet>
  );
}

export {
  DynamicPopover,
  DynamicPopoverClose,
  DynamicPopoverContent,
  DynamicPopoverPanel,
  useDynamicPopover,
  useDynamicPopoverTrigger
};
