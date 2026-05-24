import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import {
  type TreatmentDragStore,
  useTreatmentDropDisabledSnapshot
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';

interface DroppableToothWrapperProps {
  toothNumber: number;
  treatmentDragStore: TreatmentDragStore;
  getIsTreatmentDropDisabled: (toothNumber: number) => boolean;
  children: ReactNode;
}

interface DroppableToothTargetProps {
  toothNumber: number;
  isDropDisabled: boolean;
}

function DroppableToothTarget(props: DroppableToothTargetProps) {
  const { setNodeRef } = useDroppable({
    id: `tooth-${props.toothNumber}`,
    data: { toothNumber: props.toothNumber, canDrop: !props.isDropDisabled },
    disabled: props.isDropDisabled
  });

  return (
    <div ref={setNodeRef} className="pointer-events-none absolute inset-0" />
  );
}

export function DroppableToothWrapper(props: DroppableToothWrapperProps) {
  const isDropDisabled = useTreatmentDropDisabledSnapshot(
    props.treatmentDragStore,
    props.toothNumber,
    props.getIsTreatmentDropDisabled
  );

  return (
    <div className="relative w-full">
      {props.children}
      <DroppableToothTarget
        toothNumber={props.toothNumber}
        isDropDisabled={isDropDisabled}
      />
    </div>
  );
}
