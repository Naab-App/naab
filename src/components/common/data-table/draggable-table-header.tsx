import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { TableHead } from '@/components/ui/table';
import { cn } from '@/utils/common';

interface DraggableTableHeaderProps {
  id: string;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  ariaSort?: 'ascending' | 'descending' | 'none';
}

export function DraggableTableHeader(props: DraggableTableHeaderProps) {
  const sortable = useSortable({
    id: props.id,
    disabled: props.disabled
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
        sortable.isDragging && 'bg-background-surface/60 opacity-70',
        sortable.isOver && !sortable.isDragging && 'bg-primary/4'
      )}
      aria-sort={props.ariaSort}
      {...sortable.attributes}
      {...sortable.listeners}
    >
      {props.children}
      {!props.disabled && (
        <span
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary opacity-0 transition-opacity duration-150',
            sortable.isOver && !sortable.isDragging && 'opacity-100'
          )}
        />
      )}
    </TableHead>
  );
}
