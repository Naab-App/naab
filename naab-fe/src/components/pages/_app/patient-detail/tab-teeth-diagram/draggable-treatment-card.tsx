import { memo } from 'react';
import type {
  DraggableTreatment,
  DraggableTreatmentCardProps
} from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { PencilSimpleIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { useDraggableTreatmentCard } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';

export type { DraggableTreatment } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';

interface TreatmentCardPlaceHintProps {
  isDragging: boolean;
  textColor: string;
  label: string;
  swapTransitionClassName: string;
  containerClassName: string;
  hiddenTranslateClassName: string;
  textClassName: string;
}

function TreatmentCardPlaceHint(props: TreatmentCardPlaceHintProps) {
  return (
    <div
      className={cn(
        props.containerClassName,
        props.swapTransitionClassName,
        props.isDragging
          ? 'opacity-100'
          : cn(
              'pointer-events-none opacity-0',
              props.hiddenTranslateClassName
            )
      )}
    >
      <span className={props.textClassName} style={{ color: props.textColor }}>
        {props.label}
      </span>
    </div>
  );
}

function DraggableTreatmentCardComponent(props: DraggableTreatmentCardProps) {
  const card = useDraggableTreatmentCard(props);

  return (
    <div
      ref={card.setNodeRef}
      {...card.divRest}
      {...card.attributes}
      {...card.listeners}
      style={card.mergedStyle}
      onPointerDown={card.handlePointerDown}
      onClick={card.handleClick}
      onKeyDown={card.handleKeyDown}
      className={card.rootClassName}
    >
      {card.layout === 'figma-row' ? (
        <div className="relative flex h-full min-h-0 w-full min-w-0 items-center">
          <div
            className={cn(
              'flex w-full min-w-0 items-center justify-between gap-3',
              card.dragSwapTransition,
              card.isDragging
                ? 'pointer-events-none opacity-0 [transform:translateY(3px)]'
                : 'opacity-100'
            )}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className="size-4 shrink-0 rounded-full shadow-[0px_0px_0px_1px_rgba(0,0,0,0.05)]"
                style={{ backgroundColor: card.treatment.color }}
              />
              <TruncateText className="min-w-0 text-sm font-medium leading-6 text-text-primary">
                {card.treatment.name}
              </TruncateText>
            </div>
            <span
              className={cn(
                'shrink-0 text-sm font-medium tabular-nums leading-6 text-text-primary',
                card.isEdited && 'text-primary'
              )}
            >
              {formatCurrency(card.displayPrice)}
            </span>
          </div>
          <TreatmentCardPlaceHint
            isDragging={card.isDragging}
            textColor={card.dragHintTextColor}
            label={card.placeOnToothLabel}
            swapTransitionClassName={card.dragSwapTransition}
            containerClassName="absolute inset-0 flex items-center justify-center px-1"
            hiddenTranslateClassName="[transform:translateY(-4px)]"
          />
        </div>
      ) : (
        <div className="relative w-full">
          <div
            className={cn(
              'flex flex-col gap-5',
              card.dragSwapTransition,
              card.isDragging ? 'pointer-events-none opacity-0' : 'opacity-100'
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-3 shrink-0 rounded-full ring-1 ring-black/5"
                style={{ backgroundColor: card.treatment.color }}
              />
              <TruncateText className="text-xs font-medium text-text-primary">
                {card.treatment.name}
              </TruncateText>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span
                className={cn(
                  'text-lg font-semibold tabular-nums',
                  card.isEdited ? 'text-primary' : 'text-text-secondary'
                )}
              >
                {formatCurrency(card.displayPrice)}
              </span>
              {card.showEditHint && (
                <PencilSimpleIcon
                  className={cn(
                    'size-3.5 shrink-0 transition-opacity',
                    card.isEdited
                      ? 'text-primary opacity-100'
                      : 'text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
                  )}
                  weight="bold"
                />
              )}
            </div>
          </div>
          <TreatmentCardPlaceHint
            isDragging={card.isDragging}
            textColor={card.dragHintTextColor}
            label={card.placeOnToothLabel}
            swapTransitionClassName={card.dragSwapTransition}
            containerClassName="absolute inset-0 flex items-center justify-center p-2"
            hiddenTranslateClassName="[transform:translateY(-3px)]"
            textClassName="text-center text-sm font-normal leading-5"
          />
        </div>
      )}
    </div>
  );
}

export const DraggableTreatmentCard = memo(DraggableTreatmentCardComponent);

interface TreatmentDragOverlayProps {
  treatment: DraggableTreatment;
}

export function TreatmentDragOverlay(props: TreatmentDragOverlayProps) {
  return (
    <div className="pointer-events-none flex size-full items-center justify-center">
      <span
        className="block size-5 shrink-0 rounded-full shadow-md ring-2 ring-white/90"
        style={{ backgroundColor: props.treatment.color }}
      />
    </div>
  );
}
