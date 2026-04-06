import type { ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { ToothConfig } from '@/components/common/teeth-schema/teeth-schema';
import { cn } from '@/utils/common/cn';

interface DroppableToothWrapperProps {
  toothNumber: number;
  config: ToothConfig;
  isDragActive: boolean;
  isDropDisabled?: boolean;
  children: ReactNode;
}

export function DroppableToothWrapper(props: DroppableToothWrapperProps) {
  const { setNodeRef, isOver, active } = useDroppable({
    id: `tooth-${props.toothNumber}`,
    data: { toothNumber: props.toothNumber, canDrop: !props.isDropDisabled },
    disabled: props.isDragActive && props.isDropDisabled
  });

  const isDraggingTreatment = active?.data?.current?.type === 'treatment';
  const isDragHover = props.isDragActive && isDraggingTreatment && isOver;
  const isDragDisabled =
    props.isDragActive && isDraggingTreatment && props.isDropDisabled;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'relative',
        props.config.className,
        '[&_svg]:transition-[filter,opacity] [&_svg]:duration-150',
        isDragDisabled &&
          '[&_svg]:opacity-70 [&_svg]:brightness-95 [&_svg]:saturate-75',
        isDragHover &&
          cn(
            'z-10 [&_svg]:brightness-95 [&_svg]:saturate-125',
            !isDragDisabled &&
              '[&_[data-tooth-number-label]]:!text-primary'
          )
      )}
    >
      {props.children}
    </div>
  );
}
