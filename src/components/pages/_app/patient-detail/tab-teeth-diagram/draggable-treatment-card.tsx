import { forwardRef, memo, useCallback, useMemo, useRef } from 'react';
import type * as React from 'react';
import type { DraggableTreatment } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { useDraggable } from '@dnd-kit/core';
import { PencilSimpleIcon } from '@phosphor-icons/react';
import { useTheme } from 'next-themes';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DARK_BACKGROUND_BASE_RGB,
  LIGHT_BACKGROUND_BASE_RGB,
  accessibleAccentTextColor
} from '@/utils/common/accessible-accent-text';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';

export type { DraggableTreatment } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';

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
  const { t } = useTranslation();
  const { resolvedTheme } = useTheme();
  const layout = layoutProp ?? 'card';
  const surfaceRgb =
    resolvedTheme === 'dark'
      ? DARK_BACKGROUND_BASE_RGB
      : LIGHT_BACKGROUND_BASE_RGB;
  const isInteractionDisabled = disabledProp ?? false;
  const displayPrice = overriddenPrice ?? treatment.price ?? 0;
  const isEdited =
    overriddenPrice !== undefined && overriddenPrice !== treatment.price;
  const wasDraggingRef = useRef(false);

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

      wasDraggingRef.current = false;
      if (e.button === 0) {
        listeners?.onPointerDown?.(e);
      }
    },
    [isInteractionDisabled, listeners]
  );

  const handleClick = useCallback(
    (event: React.MouseEvent) => {
      if (isInteractionDisabled) return;
      if (event.button !== 0) return;
      if (wasDraggingRef.current) return;
      onClickCard?.();
    },
    [isInteractionDisabled, onClickCard]
  );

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

  const mergedStyle = (() => {
    if (layout === 'figma-row') {
      return {
        ...styleProp,
        backgroundColor: `color-mix(in srgb, ${treatment.color} ${isDragging ? 14 : 5}%, transparent)`,
        ...(isDragging
          ? {
              boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${treatment.color} 42%, transparent)`
            }
          : {})
      };
    }
    if (isDragging) {
      return {
        ...styleProp,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${treatment.color} 38%, transparent)`
      };
    }

    return styleProp;
  })();

  const dragSwapTransition =
    'transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

  const dragHintTextColor = useMemo(() => {
    const tintFraction =
      layout === 'figma-row' ? (isDragging ? 0.14 : 0.05) : 0;

    return accessibleAccentTextColor(treatment.color, surfaceRgb, tintFraction);
  }, [isDragging, layout, surfaceRgb, treatment.color]);

  return (
    <div
      ref={mergedRef}
      {...rest}
      {...attributes}
      {...listeners}
      style={mergedStyle}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        layout === 'figma-row'
          ? 'relative flex h-11 w-full min-w-0 shrink-0 items-center overflow-hidden rounded-lg px-2 transition-[background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
          : 'group relative flex flex-col gap-5 rounded-xl border border-border-default/60 bg-background-default px-3 py-2.5 transition-[box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        layout !== 'figma-row' &&
          !isInteractionDisabled &&
          'hover:border-border-default hover:bg-background-surface/50',
        layout !== 'figma-row' && 'transition-colors duration-100',
        'touch-pan-y',
        isInteractionDisabled
          ? 'cursor-not-allowed opacity-70'
          : 'cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        classNameProp
      )}
    >
      {layout === 'figma-row' ? (
        <div className="relative flex h-full min-h-0 w-full min-w-0 items-center">
          <div
            className={cn(
              'flex w-full min-w-0 items-center justify-between gap-3',
              dragSwapTransition,
              isDragging
                ? 'pointer-events-none opacity-0 [transform:translateY(3px)]'
                : 'opacity-100'
            )}
            aria-hidden={isDragging}
          >
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <span
                className="size-3 shrink-0 rounded-full shadow-[0px_0px_0px_1px_rgba(0,0,0,0.05)]"
                style={{ backgroundColor: treatment.color }}
                aria-hidden="true"
              />
              <TruncateText className="min-w-0 text-sm font-medium leading-6 text-text-primary">
                {treatment.name}
              </TruncateText>
            </div>
            <span
              className={cn(
                'shrink-0 text-sm font-medium tabular-nums leading-6 text-text-primary',
                isEdited && 'text-primary'
              )}
            >
              {formatCurrency(displayPrice)}
            </span>
          </div>
          <div
            className={cn(
              'absolute inset-0 flex items-center justify-center px-1',
              dragSwapTransition,
              isDragging
                ? 'opacity-100'
                : 'pointer-events-none opacity-0 [transform:translateY(-4px)]'
            )}
            aria-live="polite"
          >
            <span
              className="text-center text-sm font-normal leading-5 tracking-tight"
              style={{ color: dragHintTextColor }}
            >
              {t('teethDiagram.placeOnTooth')}
            </span>
          </div>
        </div>
      ) : (
        <div className="relative w-full">
          <div
            className={cn(
              'flex flex-col gap-5',
              dragSwapTransition,
              isDragging ? 'pointer-events-none opacity-0' : 'opacity-100'
            )}
            aria-hidden={isDragging}
          >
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
          </div>
          <div
            className={cn(
              'absolute inset-0 flex items-center justify-center p-2',
              dragSwapTransition,
              isDragging
                ? 'opacity-100'
                : 'pointer-events-none opacity-0 [transform:translateY(-3px)]'
            )}
            aria-live="polite"
          >
            <span
              className="text-center text-sm font-normal leading-5"
              style={{ color: dragHintTextColor }}
            >
              {t('teethDiagram.placeOnTooth')}
            </span>
          </div>
        </div>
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
