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
  lastHeight: number;
  lastTimestamp: number;
  samples: DragSample[];
  trackedVelocityY: number;
}

interface DragSample {
  y: number;
  timestamp: number;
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

function computeVelocityFromSamples(samples: DragSample[]): number {
  const latestSample = samples.at(-1);
  const oldestSample = samples.at(0);
  if (!latestSample || !oldestSample || samples.length < 2) {
    return 0;
  }

  const deltaTime = Math.max(
    latestSample.timestamp - oldestSample.timestamp,
    1
  );

  return (latestSample.y - oldestSample.y) / deltaTime;
}

function trackDragSample(session: DragSession, y: number, timestamp: number) {
  session.samples.push({ y, timestamp });

  const cutoff =
    timestamp - AI_ASSISTANT_PANEL_EXPAND_GESTURE.velocitySampleWindowMs;
  while (session.samples.length > 2 && session.samples[1].timestamp < cutoff) {
    session.samples.shift();
  }

  session.trackedVelocityY = computeVelocityFromSamples(session.samples);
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
        lastHeight: effectiveHeight,
        lastTimestamp: event.timeStamp,
        samples: [{ y: event.clientY, timestamp: event.timeStamp }],
        trackedVelocityY: 0
      };
      didDragRef.current = false;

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
        setIsDragging(true);
      }

      trackDragSample(session, event.clientY, event.timeStamp);
      session.lastTimestamp = event.timeStamp;

      const nextHeight = clampPanelHeight(
        session.startHeight - deltaY,
        collapsedHeight,
        expandedHeight
      );
      session.lastHeight = nextHeight;

      setDragHeight(nextHeight);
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

      const velocityY =
        event.timeStamp - session.lastTimestamp <=
        AI_ASSISTANT_PANEL_EXPAND_GESTURE.velocitySampleWindowMs
          ? session.trackedVelocityY
          : 0;
      const releaseHeight = session.lastHeight;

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
    [resolveExpandedFromGesture, setExpanded]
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

  return {
    effectiveHeight,
    isDragging,
    handleHeaderPointerDown,
    handleHeaderPointerMove,
    handleHeaderPointerUp,
    handleHeaderPointerCancel
  };
}

export type AiAssistantPanelExpandGestureResult = ReturnType<
  typeof useAiAssistantPanelExpandGesture
>;
