import { forwardRef, memo, useCallback, useRef } from 'react';
import type * as React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { PencilSimpleIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';

const CLICK_MOVE_THRESHOLD_PX = 5;
const TOUCH_CLICK_MAX_DURATION_MS = 180;

export interface DraggableTreatment {
  id: string;
  name: string;
  color: string;
  code?: string | null;
  price?: number;
}

interface DraggableTreatmentCardProps extends Omit<
  React.ComponentPropsWithoutRef<'div'>,
  'children'
> {
  treatment: DraggableTreatment;
  overriddenPrice?: number;
  onClickCard?: () => void;
  disabled?: boolean;
  layout?: 'card' | 'figma-row';
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') {
    ref(value);

    return;
  }
  if (ref && 'current' in ref) {
    (ref as React.MutableRefObject<T | null>).current = value;
  }
}

const DraggableTreatmentCardInner = forwardRef<
  HTMLDivElement,
  DraggableTreatmentCardProps
>(function DraggableTreatmentCardInner(props, forwardedRef) {
  const {
    treatment,
    overriddenPrice,
    onClickCard,
    layout: layoutProp,
    disabled: disabledProp,
    className: classNameProp,
    style: styleProp,
    ...rest
  } = props;
  const layout = layoutProp ?? 'card';
  const isInteractionDisabled = disabledProp ?? false;
  const displayPrice = overriddenPrice ?? treatment.price ?? 0;
  const isEdited =
    overriddenPrice !== undefined && overriddenPrice !== treatment.price;
  const wasDraggingRef = useRef(false);
  const pointerDownPosRef = useRef<{
    x: number;
    y: number;
    button: number;
    pointerType: string;
    startedAt: number;
  } | null>(null);

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `treatment-${treatment.id}`,
    disabled: isInteractionDisabled,
    data: {
      type: 'treatment',
      treatmentId: treatment.id,
      treatment,
      color: treatment.color
    }
  });

  const mergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      setNodeRef(node);
      assignRef(forwardedRef, node);
    },
    [setNodeRef, forwardedRef]
  );

  if (isDragging) {
    wasDraggingRef.current = true;
  }

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (isInteractionDisabled) return;
      if (document.querySelector('[data-dms-dialog-open="true"]')) return;

      wasDraggingRef.current = false;
      pointerDownPosRef.current = {
        x: e.clientX,
        y: e.clientY,
        button: e.button,
        pointerType: e.pointerType,
        startedAt: Date.now()
      };
      if (e.button === 0) {
        listeners?.onPointerDown?.(e);
      }
    },
    [isInteractionDisabled, listeners]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (isInteractionDisabled) return;
      const startPos = pointerDownPosRef.current;
      if (!startPos) return;

      const movedDistance = Math.sqrt(
        Math.pow(e.clientX - startPos.x, 2) +
          Math.pow(e.clientY - startPos.y, 2)
      );
      const pressDurationMs = Date.now() - startPos.startedAt;
      const isTouchTapIntent =
        startPos.pointerType !== 'touch' ||
        pressDurationMs <= TOUCH_CLICK_MAX_DURATION_MS;

      if (
        startPos.button === 0 &&
        !wasDraggingRef.current &&
        movedDistance < CLICK_MOVE_THRESHOLD_PX &&
        isTouchTapIntent &&
        onClickCard
      ) {
        onClickCard();
      }
      pointerDownPosRef.current = null;
    },
    [isInteractionDisabled, onClickCard]
  );

  const handlePointerCancel = useCallback(() => {
    pointerDownPosRef.current = null;
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (isInteractionDisabled) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClickCard?.();

        return;
      }
      listeners?.onKeyDown?.(e);
    },
    [isInteractionDisabled, listeners, onClickCard]
  );

  const rowTintStyle =
    layout === 'figma-row'
      ? ({
          backgroundColor: `color-mix(in srgb, ${treatment.color} 5%, transparent)`
        } as const)
      : undefined;

  const mergedStyle =
    rowTintStyle !== undefined || styleProp !== undefined
      ? { ...rowTintStyle, ...styleProp }
      : styleProp;

  return (
    <div
      ref={mergedRef}
      {...rest}
      {...attributes}
      {...listeners}
      style={mergedStyle}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onKeyDown={handleKeyDown}
      className={cn(
        layout === 'figma-row'
          ? 'relative flex w-full min-w-0 max-w-full items-center justify-between gap-3 overflow-hidden rounded-lg px-2 py-2'
          : 'group relative flex flex-col gap-5 rounded-xl border border-border-default/60 bg-background-default px-3 py-2.5',
        layout !== 'figma-row' &&
          !isInteractionDisabled &&
          'hover:border-border-default hover:bg-background-surface/50',
        layout !== 'figma-row' && 'transition-colors duration-100',
        'touch-pan-y',
        isInteractionDisabled
          ? 'cursor-not-allowed opacity-70'
          : 'cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        isDragging && 'opacity-40 shadow-none',
        classNameProp
      )}
    >
      {layout === 'figma-row' ? (
        <>
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <span
              className="size-3 shrink-0 rounded-full shadow-[0px_0px_0px_1px_rgba(0,0,0,0.05)]"
              style={{ backgroundColor: treatment.color }}
              aria-hidden="true"
            />
            <TruncateText className="min-w-0 text-sm font-medium leading-4 text-text-primary">
              {treatment.name}
            </TruncateText>
          </div>
          <span
            className={cn(
              'shrink-0 text-sm font-medium tabular-nums leading-7 text-text-primary',
              isEdited && 'text-primary'
            )}
          >
            {formatCurrency(displayPrice)}
          </span>
        </>
      ) : (
        <>
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="size-3 shrink-0 rounded-full ring-1 ring-black/5"
              style={{ backgroundColor: treatment.color }}
              aria-hidden="true"
            />
            <TruncateText className="text-xs font-medium text-text-primary">
              {treatment.name}
            </TruncateText>
          </div>
          <div className="flex items-center justify-between gap-1">
            <span
              className={cn(
                'text-lg font-semibold tabular-nums',
                isEdited ? 'text-primary' : 'text-text-secondary'
              )}
            >
              {formatCurrency(displayPrice)}
            </span>
            {(isEdited || onClickCard) && (
              <PencilSimpleIcon
                className={cn(
                  'size-3.5 shrink-0 transition-opacity',
                  isEdited
                    ? 'text-primary opacity-100'
                    : 'text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
                )}
                weight="bold"
                aria-hidden="true"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
});

export const DraggableTreatmentCard = memo(DraggableTreatmentCardInner);

interface TreatmentDragOverlayProps {
  treatment: DraggableTreatment;
}

export function TreatmentDragOverlay(props: TreatmentDragOverlayProps) {
  const { treatment } = props;

  return (
    <div className="pointer-events-none flex size-full items-center justify-center">
      <span
        className="block size-5 shrink-0 rounded-full shadow-md ring-2 ring-white/90"
        style={{ backgroundColor: treatment.color }}
      />
    </div>
  );
}
