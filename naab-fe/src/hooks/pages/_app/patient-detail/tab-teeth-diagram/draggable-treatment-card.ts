import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import type { DraggableTreatmentCardProps } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { useDraggable } from '@dnd-kit/core';
import { useTranslation } from 'react-i18next';
import {
  LIGHT_BACKGROUND_BASE_RGB,
  accessibleAccentTextColor
} from '@/utils/common/accessible-accent-text';
import { cn } from '@/utils/common/cn';

const DRAG_SWAP_TRANSITION =
  'transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

function buildCardSurfaceStyle(options: {
  layout: NonNullable<DraggableTreatmentCardProps['layout']>;
  treatmentColor: string;
  isDragging: boolean;
  style?: CSSProperties;
}): CSSProperties | undefined {
  if (options.layout === 'figma-row') {
    return {
      ...options.style,
      backgroundColor: `color-mix(in srgb, ${options.treatmentColor} ${options.isDragging ? 14 : 5}%, transparent)`,
      ...(options.isDragging
        ? {
            boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${options.treatmentColor} 42%, transparent)`
          }
        : {})
    };
  }

  if (options.isDragging) {
    return {
      ...options.style,
      boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${options.treatmentColor} 38%, transparent)`
    };
  }

  return options.style;
}

export function useDraggableTreatmentCard(props: DraggableTreatmentCardProps) {
  const {
    treatment,
    overriddenPrice,
    onClickCard,
    disabled,
    layout: layoutProp,
    className,
    style,
    ...divRest
  } = props;
  const { t } = useTranslation();
  const layout = layoutProp ?? 'card';
  const isInteractionDisabled = disabled ?? false;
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

  useEffect(() => {
    if (isDragging) {
      wasDraggingRef.current = true;
    }
  }, [isDragging]);

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (isInteractionDisabled) return;

      wasDraggingRef.current = false;
      if (event.button === 0) {
        listeners?.onPointerDown?.(event);
      }
    },
    [isInteractionDisabled, listeners]
  );

  const handleClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (isInteractionDisabled) return;
      if (event.button !== 0) return;
      if (wasDraggingRef.current) return;
      onClickCard?.();
    },
    [isInteractionDisabled, onClickCard]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (isInteractionDisabled) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onClickCard?.();

        return;
      }
      listeners?.onKeyDown?.(event);
    },
    [isInteractionDisabled, listeners, onClickCard]
  );

  const mergedStyle = useMemo(
    () =>
      buildCardSurfaceStyle({
        layout,
        treatmentColor: treatment.color,
        isDragging,
        style
      }),
    [isDragging, layout, style, treatment.color]
  );

  const dragHintTextColor = useMemo(() => {
    const tintFraction =
      layout === 'figma-row' ? (isDragging ? 0.14 : 0.05) : 0;

    return accessibleAccentTextColor(
      treatment.color,
      LIGHT_BACKGROUND_BASE_RGB,
      tintFraction
    );
  }, [isDragging, layout, treatment.color]);

  const rootClassName = cn(
    layout === 'figma-row'
      ? 'relative flex h-[52px] w-full min-w-0 shrink-0 items-center overflow-hidden rounded-lg px-2 transition-[background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
      : 'group relative flex flex-col gap-5 rounded-xl border border-border-default/60 bg-background-default px-3 py-2.5 transition-[box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
    layout !== 'figma-row' &&
      !isInteractionDisabled &&
      'hover:border-border-default hover:bg-background-surface/50',
    layout !== 'figma-row' && 'transition-colors duration-100',
    'touch-pan-y',
    isInteractionDisabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
    className
  );

  return {
    treatment,
    layout,
    displayPrice,
    isEdited,
    isDragging,
    dragHintTextColor,
    placeOnToothLabel: t('teethDiagram.placeOnTooth'),
    dragSwapTransition: DRAG_SWAP_TRANSITION,
    mergedStyle,
    rootClassName,
    attributes,
    listeners,
    setNodeRef,
    divRest,
    handlePointerDown,
    handleClick,
    handleKeyDown,
    showEditHint: isEdited || Boolean(onClickCard)
  };
}
