import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState
} from 'react';
import { persistAiAssistantPanelExpanded } from '@/lib/convex/user-preferences-sync';
import {
  AI_ASSISTANT_PANEL_EXPAND_GESTURE,
  computeAiAssistantPanelHeight
} from '@/constants/core/ai-assistant-panel-layout';
import type { AiAssistantResult } from '@/hooks/core/ai-assistant';
import { useAiAssistantStore } from '@/stores/ai-assistant';

interface DragSession {
  pointerId: number;
  startY: number;
  startHeight: number;
  lastY: number;
  lastTimestamp: number;
}

function isHeaderControlTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }

  return (
    target.closest('[data-ai-assistant-header-control]') !== null ||
    target.closest('[data-dms-floating-overlay]') !== null
  );
}

function clampPanelHeight(
  height: number,
  collapsedHeight: number,
  expandedHeight: number
): number {
  return Math.min(expandedHeight, Math.max(collapsedHeight, height));
}

export function useAiAssistantPanelExpandGesture(
  aiAssistant: AiAssistantResult
) {
  const setExpanded = useAiAssistantStore((state) => state.setExpanded);
  const [, forceHeightRefresh] = useReducer((count: number) => count + 1, 0);
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragSessionRef = useRef<DragSession | null>(null);
  const didDragRef = useRef(false);
  const suppressClickRef = useRef(false);

  const collapsedHeight = computeAiAssistantPanelHeight(false);
  const expandedHeight = computeAiAssistantPanelHeight(true);
  const restingHeight = computeAiAssistantPanelHeight(aiAssistant.isExpanded);
  const effectiveHeight = dragHeight ?? restingHeight;

  useEffect(() => {
    const handleResize = () => forceHeightRefresh();
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const resolveExpandedFromHeight = useCallback(
    (height: number) => {
      const midpoint = (collapsedHeight + expandedHeight) / 2;

      return height >= midpoint;
    },
    [collapsedHeight, expandedHeight]
  );

  const resolveExpandedFromGesture = useCallback(
    (height: number, velocityY: number) => {
      if (
        Math.abs(velocityY) >=
        AI_ASSISTANT_PANEL_EXPAND_GESTURE.velocityThresholdPxPerMs
      ) {
        return velocityY < 0;
      }

      return resolveExpandedFromHeight(height);
    },
    [resolveExpandedFromHeight]
  );

  const handleHeaderPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (isHeaderControlTarget(event.target)) {
        return;
      }

      dragSessionRef.current = {
        pointerId: event.pointerId,
        startY: event.clientY,
        startHeight: effectiveHeight,
        lastY: event.clientY,
        lastTimestamp: event.timeStamp
      };
      didDragRef.current = false;
      suppressClickRef.current = false;

      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    },
    [effectiveHeight]
  );

  const handleHeaderPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) {
        return;
      }

      const deltaY = event.clientY - session.startY;
      if (
        Math.abs(deltaY) < AI_ASSISTANT_PANEL_EXPAND_GESTURE.dragActivationPx
      ) {
        return;
      }

      if (!didDragRef.current) {
        didDragRef.current = true;
        suppressClickRef.current = true;
        setIsDragging(true);
      }

      session.lastY = event.clientY;
      session.lastTimestamp = event.timeStamp;

      setDragHeight(
        clampPanelHeight(
          session.startHeight - deltaY,
          collapsedHeight,
          expandedHeight
        )
      );
    },
    [collapsedHeight, expandedHeight]
  );

  const finishDrag = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) {
        return;
      }

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      const deltaTime = Math.max(event.timeStamp - session.lastTimestamp, 1);
      const velocityY = (event.clientY - session.lastY) / deltaTime;
      const releaseHeight =
        dragHeight ??
        clampPanelHeight(
          session.startHeight - (event.clientY - session.startY),
          collapsedHeight,
          expandedHeight
        );

      if (didDragRef.current) {
        const nextExpanded = resolveExpandedFromGesture(
          releaseHeight,
          velocityY
        );
        setExpanded(nextExpanded);
        persistAiAssistantPanelExpanded(nextExpanded);
      }

      dragSessionRef.current = null;
      setDragHeight(null);
      setIsDragging(false);
      forceHeightRefresh();
    },
    [
      collapsedHeight,
      dragHeight,
      expandedHeight,
      resolveExpandedFromGesture,
      setExpanded
    ]
  );

  const handleHeaderPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      finishDrag(event);
    },
    [finishDrag]
  );

  const handleHeaderPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      finishDrag(event);
    },
    [finishDrag]
  );

  const consumeHeaderClickSuppression = useCallback(() => {
    if (!suppressClickRef.current) {
      return false;
    }

    suppressClickRef.current = false;

    return true;
  }, []);

  return {
    effectiveHeight,
    isDragging,
    handleHeaderPointerDown,
    handleHeaderPointerMove,
    handleHeaderPointerUp,
    handleHeaderPointerCancel,
    consumeHeaderClickSuppression
  };
}

export type AiAssistantPanelExpandGestureResult = ReturnType<
  typeof useAiAssistantPanelExpandGesture
>;
