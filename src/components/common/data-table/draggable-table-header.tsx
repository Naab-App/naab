import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { TableHead } from '@/components/ui/table';
import { cn } from '@/utils/common/cn';

interface DraggableTableHeaderProps {
  id: string;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  ariaSort?: 'ascending' | 'descending' | 'none';
  isColumnDragging?: boolean;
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
        !props.disabled && 'group/drag-header touch-none select-none',
        sortable.isDragging &&
          'bg-primary/6 shadow-sm ring-1 ring-primary/15 rounded-t-md',
        !sortable.isDragging &&
          props.isColumnDragging &&
          'bg-primary/3 transition-colors duration-200'
      )}
      aria-sort={props.ariaSort}
      {...sortable.attributes}
      {...sortable.listeners}
    >
      {props.children}
    </TableHead>
  );
}
