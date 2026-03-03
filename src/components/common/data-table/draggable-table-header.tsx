import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import { TableHead } from '@/components/ui/table';
import { cn } from '@/utils/common/cn';

interface DraggableTableHeaderProps {
  id: string;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  ariaSort?: 'ascending' | 'descending' | 'none';
}

const NO_LAYOUT_ANIMATION = () => false;

export function DraggableTableHeader(props: DraggableTableHeaderProps) {
  const sortable = useSortable({
    id: props.id,
    disabled: props.disabled,
    animateLayoutChanges: NO_LAYOUT_ANIMATION
  });

  const style: React.CSSProperties = {
    ...props.style,
    transform: CSS.Transform.toString(
      sortable.transform
        ? { ...sortable.transform, scaleX: 1, scaleY: 1 }
        : null
    ),
    transition: sortable.transition,
    zIndex: sortable.isDragging ? 30 : undefined,
    position: sortable.isDragging ? 'relative' : undefined
  };

  return (
    <TableHead
      ref={sortable.setNodeRef}
      style={style}
      className={cn(
        props.className,
        !props.disabled && 'group/drag-header',
        sortable.isDragging &&
          'bg-primary/6 shadow-sm ring-1 ring-primary/15 rounded-t-md'
      )}
      aria-sort={props.ariaSort}
      {...sortable.attributes}
    >
      {!props.disabled && (
        <span
          ref={sortable.setActivatorNodeRef}
          className={cn(
            'inline-flex shrink-0 cursor-grab active:cursor-grabbing touch-none select-none rounded p-0.5 text-text-tertiary transition-colors',
            sortable.isDragging && 'text-text-primary'
          )}
          {...sortable.listeners}
          aria-hidden
        >
          <DotsSixVerticalIcon className="size-4" weight="bold" />
        </span>
      )}
      <span className="min-w-0 flex-1">{props.children}</span>
    </TableHead>
  );
}
