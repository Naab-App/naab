import type {
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  PointerEvent as ReactPointerEvent
} from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';

import { ToothSchema } from './tooth-schema';
import type { TeethData, ToothStatus } from './types';
import { cn } from '@/utils/common';

interface TeethSchemaProps {
  selectedTooth?: number | null;
  onToothSelect?: (toothNumber: number) => void;

  selectedTeeth?: number[];
  onSelectionChange?: (teeth: number[]) => void;
  enableDragSelect?: boolean;

  getToothStatus?: (toothNumber: number) => ToothStatus;
  teethData?: TeethData;

  orientation?: 'vertical' | 'horizontal';

  renderToothWrapper?: (
    toothNumber: number,
    toothElement: ReactNode
  ) => ReactNode;
}

const TEETH_CONFIG = [
  { tooth: 21, size: 33, className: 'absolute left-34.5 top-2.5' },
  { tooth: 22, size: 30, className: 'absolute left-42 top-4' },
  { tooth: 23, size: 36, className: 'absolute left-46.5 top-7.5' },
  { tooth: 24, size: 38, className: 'absolute left-50 top-12.5' },
  { tooth: 25, size: 40, className: 'absolute left-52.5 top-18.5' },
  { tooth: 26, size: 47, className: 'absolute left-54.5 top-24.5' },
  { tooth: 27, size: 47, className: 'absolute left-55.5 top-34.5' },
  { tooth: 28, size: 43, className: 'absolute left-56.5 top-44.5' },
  { tooth: 11, size: 35, className: 'absolute left-26 top-2.5' },
  { tooth: 12, size: 31, className: 'absolute left-19 top-4' },
  { tooth: 13, size: 35, className: 'absolute left-14 top-8' },
  { tooth: 14, size: 40, className: 'absolute left-9.5 top-12.5' },
  { tooth: 15, size: 40, className: 'absolute left-6.5 top-18.5' },
  { tooth: 16, size: 47, className: 'absolute left-3 top-24.5' },
  { tooth: 17, size: 47, className: 'absolute left-2 top-34.5' },
  { tooth: 18, size: 45, className: 'absolute left-1 top-44' },
  { tooth: 48, size: 45, className: 'absolute left-2 top-62' },
  { tooth: 47, size: 45, className: 'absolute left-2 top-71' },
  { tooth: 46, size: 48, className: 'absolute left-3 top-80.5' },
  { tooth: 45, size: 43, className: 'absolute left-6 top-90' },
  { tooth: 44, size: 39, className: 'absolute left-9.5 top-95' },
  { tooth: 43, size: 35, className: 'absolute left-14 top-99.5' },
  { tooth: 42, size: 30, className: 'absolute left-19.5 top-102.5' },
  { tooth: 41, size: 34, className: 'absolute left-26.5 top-103' },
  { tooth: 31, size: 34, className: 'absolute left-34.5 top-103' },
  { tooth: 32, size: 30, className: 'absolute left-42 top-102.5' },
  { tooth: 33, size: 35, className: 'absolute left-46.5 top-100' },
  { tooth: 34, size: 40, className: 'absolute left-50 top-95' },
  { tooth: 35, size: 40, className: 'absolute left-52.5 top-90' },
  { tooth: 36, size: 48, className: 'absolute left-54.5 top-80.5' },
  { tooth: 37, size: 48, className: 'absolute left-55.5 top-70.5' },
  { tooth: 38, size: 42, className: 'absolute left-57 top-62' }
];

export function TeethSchema(props: TeethSchemaProps) {
  const {
    orientation: orientationProp,
    selectedTooth,
    onToothSelect,
    selectedTeeth: selectedTeethProp,
    onSelectionChange,
    enableDragSelect: enableDragSelectProp,
    getToothStatus,
    teethData,
    renderToothWrapper
  } = props;

  const orientation = orientationProp ?? 'vertical';
  const isHorizontal = orientation === 'horizontal';

  const isMultiSelect = typeof onSelectionChange === 'function';
  const enableDragSelect = enableDragSelectProp ?? isMultiSelect;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const ignoreNextClickRef = useRef(false);
  const dragSessionRef = useRef<DragSession | null>(null);

  const [isDragSelecting, setIsDragSelecting] = useState(false);
  const [dragPreviewTeeth, setDragPreviewTeeth] = useState<number[] | null>(
    null
  );

  const getStatus = (toothNumber: number): ToothStatus => {
    if (teethData && teethData[toothNumber]) {
      return teethData[toothNumber].status;
    }
    return getToothStatus ? getToothStatus(toothNumber) : 'healthy';
  };

  const selectedTeeth = useMemo(() => {
    if (isMultiSelect) return selectedTeethProp ?? [];
    return selectedTooth != null ? [selectedTooth] : [];
  }, [isMultiSelect, selectedTeethProp, selectedTooth]);

  const effectiveSelectedTeeth = dragPreviewTeeth ?? selectedTeeth;
  const effectiveSelectedSet = useMemo(
    () => new Set(effectiveSelectedTeeth),
    [effectiveSelectedTeeth]
  );

  const getToothAtPoint = useCallback((clientX: number, clientY: number) => {
    if (typeof document === 'undefined') return null;

    const el = document.elementFromPoint(
      clientX,
      clientY
    ) as HTMLElement | null;
    const toothEl = el?.closest?.('[data-tooth]') as HTMLElement | null;
    if (!toothEl) return null;
    if (!containerRef.current?.contains(toothEl)) return null;

    const toothNumber = Number(toothEl.dataset.tooth);
    return Number.isFinite(toothNumber) ? toothNumber : null;
  }, []);

  const computePreviewSelection = useCallback((session: DragSession) => {
    const touched = Array.from(session.touched).sort((a, b) => a - b);

    if (session.mode === 'replace') return touched;

    const baseSet = new Set(session.baseSelection);
    if (session.mode === 'add') {
      for (const tooth of touched) baseSet.add(tooth);
    } else {
      for (const tooth of touched) {
        if (baseSet.has(tooth)) baseSet.delete(tooth);
        else baseSet.add(tooth);
      }
    }
    return Array.from(baseSet).sort((a, b) => a - b);
  }, []);

  const handleToothClick = useCallback(
    (
      toothNumber: number,
      event?: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>
    ) => {
      if (!isMultiSelect) {
        onToothSelect?.(toothNumber);
        return;
      }

      if (ignoreNextClickRef.current) {
        ignoreNextClickRef.current = false;
        return;
      }

      event?.stopPropagation();

      const isToggle = !!event && (event.metaKey || event.ctrlKey);
      const isAdd = !!event && event.shiftKey;

      if (!isToggle && !isAdd) {
        onSelectionChange?.([toothNumber]);
        return;
      }

      const nextSet = new Set(selectedTeethProp ?? []);
      if (isToggle) {
        if (nextSet.has(toothNumber)) nextSet.delete(toothNumber);
        else nextSet.add(toothNumber);
      } else {
        nextSet.add(toothNumber);
      }
      onSelectionChange?.(Array.from(nextSet).sort((a, b) => a - b));
    },
    [isMultiSelect, onSelectionChange, onToothSelect, selectedTeethProp]
  );

  const handleBackgroundClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!isMultiSelect) return;
      if (isDragSelecting) return;

      if (ignoreNextClickRef.current) {
        ignoreNextClickRef.current = false;
        return;
      }

      const target = event.target as HTMLElement;
      const toothEl = target.closest?.('[data-tooth]');
      if (toothEl && containerRef.current?.contains(toothEl)) return;

      onSelectionChange?.([]);
    },
    [isMultiSelect, isDragSelecting, onSelectionChange]
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!isMultiSelect || !enableDragSelect) return;
      if (event.button !== 0) return;
      if (event.pointerType === 'touch') return;

      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const maxX = Math.max(rect.left, rect.right - 1);
      const maxY = Math.max(rect.top, rect.bottom - 1);
      const startX = Math.min(Math.max(event.clientX, rect.left), maxX);
      const startY = Math.min(Math.max(event.clientY, rect.top), maxY);

      const mode: DragMode = event.shiftKey
        ? 'add'
        : event.metaKey || event.ctrlKey
          ? 'toggle'
          : 'replace';

      dragSessionRef.current = {
        pointerId: event.pointerId,
        startX,
        startY,
        mode,
        baseSelection: selectedTeeth,
        touched: new Set<number>(),
        isDragging: false
      };

      container.setPointerCapture(event.pointerId);
    },
    [enableDragSelect, isMultiSelect, selectedTeeth]
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) return;

      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const maxX = Math.max(rect.left, rect.right - 1);
      const maxY = Math.max(rect.top, rect.bottom - 1);
      const x = Math.min(Math.max(event.clientX, rect.left), maxX);
      const y = Math.min(Math.max(event.clientY, rect.top), maxY);

      const distance = Math.hypot(x - session.startX, y - session.startY);
      const DRAG_THRESHOLD_PX = 6;

      if (!session.isDragging) {
        if (distance < DRAG_THRESHOLD_PX) return;
        session.isDragging = true;
        setIsDragSelecting(true);

        const startTooth = getToothAtPoint(session.startX, session.startY);
        if (startTooth !== null) session.touched.add(startTooth);
      }

      const tooth = getToothAtPoint(x, y);
      if (tooth !== null) session.touched.add(tooth);

      setDragPreviewTeeth(computePreviewSelection(session));
    },
    [computePreviewSelection, getToothAtPoint]
  );

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) return;

      const container = containerRef.current;
      if (container?.hasPointerCapture(event.pointerId)) {
        container.releasePointerCapture(event.pointerId);
      }

      if (session.isDragging) {
        onSelectionChange?.(computePreviewSelection(session));
        ignoreNextClickRef.current = true;
      }

      dragSessionRef.current = null;
      setIsDragSelecting(false);
      setDragPreviewTeeth(null);
    },
    [computePreviewSelection, onSelectionChange]
  );

  const handlePointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = dragSessionRef.current;
      if (!session || session.pointerId !== event.pointerId) return;

      const container = containerRef.current;
      if (container?.hasPointerCapture(event.pointerId)) {
        container.releasePointerCapture(event.pointerId);
      }

      dragSessionRef.current = null;
      setIsDragSelecting(false);
      setDragPreviewTeeth(null);
    },
    []
  );

  return (
    <div
      ref={containerRef}
      data-dragging={isDragSelecting}
      className={cn(
        'group/teeth relative flex items-center justify-center overflow-hidden select-none',
        isDragSelecting && 'cursor-crosshair',
        isHorizontal ? 'h-44 sm:h-52 md:h-64 w-full' : 'h-vw w-68'
      )}
      onClick={handleBackgroundClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    >
      {isMultiSelect && isDragSelecting && (
        <div className="pointer-events-none absolute top-3 right-3 z-10">
          <div className="flex items-center gap-2 rounded-full border border-border-subtle bg-background-surface/90 px-3 py-1.5 shadow-sm">
            <span className="inline-flex h-2 w-2 rounded-full bg-primary" />
            <span className="text-xs font-semibold text-text-primary tabular-nums">
              {effectiveSelectedTeeth.length}
            </span>
          </div>
        </div>
      )}
      <div
        className={cn(
          'relative h-114 w-68',
          isHorizontal &&
            'rotate-90 origin-center scale-[0.55] sm:scale-[0.70] md:scale-[0.85] relative left-0 top-0.5'
        )}
      >
        {TEETH_CONFIG.map((config) => {
          const toothElement = (
            <ToothSchema
              key={config.tooth}
              tooth={config.tooth}
              size={config.size}
              className={config.className}
              status={getStatus(config.tooth)}
              isSelected={effectiveSelectedSet.has(config.tooth)}
              onClick={isMultiSelect ? handleToothClick : onToothSelect}
            />
          );
          if (renderToothWrapper) {
            return renderToothWrapper(config.tooth, toothElement);
          }
          return toothElement;
        })}
      </div>
    </div>
  );
}

type DragMode = 'replace' | 'add' | 'toggle';

interface DragSession {
  pointerId: number;
  startX: number;
  startY: number;
  mode: DragMode;
  baseSelection: number[];
  touched: Set<number>;
  isDragging: boolean;
}

export { TEETH_CONFIG };
