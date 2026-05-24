import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CSSProperties, ReactNode } from 'react';
import { TableHead } from '@/components/ui/table';
import { cn } from '@/utils/common/cn';

interface DraggableTableHeaderProps {
  id: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  columnSort?: 'ascending' | 'descending' | 'none';
}

export function DraggableTableHeader(props: DraggableTableHeaderProps) {
  const sortable = useSortable({
    id: props.id,
    animateLayoutChanges: () => false
  });

  return (
    <TableHead
      ref={sortable.setNodeRef}
      style={{
        ...props.style,
        transform: CSS.Transform.toString(
          sortable.transform
            ? { ...sortable.transform, scaleX: 1, scaleY: 1 }
            : null
        ),
        transition: sortable.transition,
        ...(sortable.isDragging ? { position: 'relative', zIndex: 30 } : null)
      }}
      className={cn(
        props.className,
        'group/drag-header touch-none select-none',
        sortable.isDragging &&
          'bg-primary/6 shadow-sm ring-1 ring-primary/15 rounded-t-md'
      )}
      data-sort={props.columnSort}
      {...sortable.attributes}
      {...sortable.listeners}
    >
      {props.children}
    </TableHead>
  );
}
