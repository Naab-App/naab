import { memo } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';

export interface DraggableTreatment {
  id: string;
  name: string;
  color: string;
  code?: string | null;
  price?: number;
}

interface DraggableTreatmentCardProps {
  treatment: DraggableTreatment;
}

export const DraggableTreatmentCard = memo(function DraggableTreatmentCard(
  props: DraggableTreatmentCardProps
) {
  const { treatment } = props;

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `treatment-${treatment.id}`,
    data: {
      type: 'treatment',
      treatmentId: treatment.id,
      treatment,
      color: treatment.color
    }
  });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(
        'group flex w-full select-none items-center gap-3 rounded-xl border px-3.5 py-3 text-start',
        'border-border-default/60 bg-background-default transition-all duration-100',
        'hover:border-border-default hover:bg-background-surface/50',
        'cursor-grab active:cursor-grabbing',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        isDragging && 'opacity-40 shadow-none'
      )}
    >
      <DotsSixVerticalIcon
        className="size-4 shrink-0 text-text-tertiary/50 group-hover:text-text-tertiary"
        weight="bold"
      />
      <span
        className="size-4 rounded-[10px] shrink-0 ring-1 ring-black/5"
        style={{ backgroundColor: treatment.color }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate leading-tight">
          {treatment.name}
        </p>
        {treatment.code && (
          <p className="text-[11px] text-text-tertiary truncate leading-tight">
            {treatment.code}
          </p>
        )}
      </div>
      {treatment.price !== undefined && treatment.price > 0 && (
        <span className="text-sm font-medium text-text-secondary tabular-nums shrink-0">
          {formatCurrency(treatment.price)}
        </span>
      )}
    </div>
  );
});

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
