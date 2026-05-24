import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import {
  type TreatmentDragStore,
  useTreatmentDragStoreSnapshot
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';
import { cn } from '@/utils/common/cn';

interface DroppableToothWrapperProps {
  toothNumber: number;
  treatmentDragStore: TreatmentDragStore;
  getIsTreatmentDropDisabled: (
    toothNumber: number,
    treatmentId: string
  ) => boolean;
  children: ReactNode;
}

export function DroppableToothWrapper(props: DroppableToothWrapperProps) {
  const activeTreatment = useTreatmentDragStoreSnapshot(
    props.treatmentDragStore
  );
  const isDropDisabled = activeTreatment
    ? props.getIsTreatmentDropDisabled(
        props.toothNumber,
        activeTreatment.id
      )
    : false;
  const { setNodeRef, isOver } = useDroppable({
    id: `tooth-${props.toothNumber}`,
    data: { toothNumber: props.toothNumber, canDrop: !isDropDisabled },
    disabled: isDropDisabled
  });
  const isDragOver = isOver && !isDropDisabled;

  return (
    <div
      className={cn(
        'relative w-full',
        '[&_svg]:transition-[filter,opacity] [&_svg]:duration-150',
        isDropDisabled &&
          '[&_svg]:opacity-70 [&_svg]:brightness-95 [&_svg]:saturate-75',
        isDragOver &&
          'z-10 [&_svg]:brightness-95 [&_svg]:saturate-125 [&_[data-tooth-number-label]]:!text-primary'
      )}
    >
      {props.children}
      <div ref={setNodeRef} className="pointer-events-none absolute inset-0" />
    </div>
  );
}
