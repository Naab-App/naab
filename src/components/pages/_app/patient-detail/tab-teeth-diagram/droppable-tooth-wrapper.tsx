import { useLayoutEffect, useRef } from 'react';
import type { ReactNode, RefObject } from 'react';
import { useDroppable } from '@dnd-kit/core';
import {
  type TreatmentDragStore,
  useTreatmentDropDisabledSnapshot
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

interface DroppableToothTargetProps {
  toothNumber: number;
  isDropDisabled: boolean;
  rootRef: RefObject<HTMLDivElement | null>;
}

function DroppableToothTarget(props: DroppableToothTargetProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `tooth-${props.toothNumber}`,
    data: { toothNumber: props.toothNumber, canDrop: !props.isDropDisabled },
    disabled: props.isDropDisabled
  });

  useLayoutEffect(() => {
    const root = props.rootRef.current;
    if (!root) {
      return;
    }

    if (isOver && !props.isDropDisabled) {
      root.dataset.dragOver = 'true';

      return () => {
        delete root.dataset.dragOver;
      };
    }

    delete root.dataset.dragOver;

    return () => {
      delete root.dataset.dragOver;
    };
  }, [isOver, props.isDropDisabled, props.rootRef]);

  return (
    <div
      ref={setNodeRef}
      className="pointer-events-none absolute inset-0"
    />
  );
}

export function DroppableToothWrapper(props: DroppableToothWrapperProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const isDropDisabled = useTreatmentDropDisabledSnapshot(
    props.treatmentDragStore,
    props.toothNumber,
    props.getIsTreatmentDropDisabled
  );

  return (
    <div
      ref={rootRef}
      className={cn(
        'relative w-full',
        '[&_svg]:transition-[filter,opacity] [&_svg]:duration-150',
        isDropDisabled &&
          '[&_svg]:opacity-70 [&_svg]:brightness-95 [&_svg]:saturate-75',
        'data-[drag-over=true]:z-10 data-[drag-over=true]:[&_svg]:brightness-95 data-[drag-over=true]:[&_svg]:saturate-125',
        'data-[drag-over=true]:[&_[data-tooth-number-label]]:!text-primary'
      )}
    >
      {props.children}
      <DroppableToothTarget
        toothNumber={props.toothNumber}
        isDropDisabled={isDropDisabled}
        rootRef={rootRef}
      />
    </div>
  );
}
