import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';

interface ColumnSettingsItemProps {
  columnSettingsItem: {
    column: {
      id: string;
      header: string;
    };
    sortableDisabled?: boolean;
  };
  inDrawer?: boolean;
}

export function ColumnSettingsItem(props: ColumnSettingsItemProps) {
  const sortable = useSortable({
    id: props.columnSettingsItem.column.id,
    disabled: props.columnSettingsItem.sortableDisabled
  });

  return (
    <div
      ref={sortable.setNodeRef}
      data-column-settings-item-id={props.columnSettingsItem.column.id}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition
      }}
      className={cn(
        'flex touch-none items-center rounded-md transition-colors',
        props.inDrawer
          ? 'min-h-9 gap-3 px-3 py-2.5'
          : 'min-h-7 gap-2 px-2 py-2',
        sortable.isDragging
          ? 'pointer-events-none opacity-0 outline-none ring-0'
          : 'hover:bg-background-surface',
        props.columnSettingsItem.sortableDisabled
          ? 'cursor-default'
          : 'cursor-grab active:cursor-grabbing'
      )}
      {...sortable.attributes}
      {...sortable.listeners}
    >
      <span
        className={cn(
          'rounded p-0.5 text-text-tertiary',
          props.columnSettingsItem.sortableDisabled && 'opacity-40'
        )}
      >
        <DotsSixVerticalIcon
          className={props.inDrawer ? 'size-5' : 'size-4'}
          weight="bold"
        />
      </span>
      <TruncateText
        className={cn(
          'flex-1 font-medium text-text-primary',
          props.inDrawer ? 'text-base' : 'text-sm'
        )}
      >
        {props.columnSettingsItem.column.header}
      </TruncateText>
    </div>
  );
}
