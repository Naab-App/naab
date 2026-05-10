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
      visible: boolean;
    };
    toggleDisabled?: boolean;
    sortableDisabled?: boolean;
    onToggleVisibility: () => void;
  };
  inDrawer?: boolean;
}

export function ColumnSettingsItem(props: ColumnSettingsItemProps) {
  const { columnSettingsItem, inDrawer } = props;

  const sortable = useSortable({
    id: columnSettingsItem.column.id,
    disabled: columnSettingsItem.sortableDisabled
  });

  const style = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
    zIndex: sortable.isDragging ? 50 : undefined
  };

  return (
    <div
      ref={sortable.setNodeRef}
      data-column-settings-item-id={columnSettingsItem.column.id}
      style={style}
      className={cn(
        'group flex items-center gap-2 rounded-md touch-none transition-colors',
        inDrawer ? 'min-h-9 px-3 py-2.5 gap-3' : 'min-h-7 px-2 py-2',
        sortable.isDragging
          ? 'pointer-events-none opacity-0 outline-none ring-0'
          : 'hover:bg-background-surface',
        !columnSettingsItem.column.visible &&
          !sortable.isDragging &&
          'opacity-60',
        columnSettingsItem.sortableDisabled
          ? 'cursor-default'
          : 'cursor-grab active:cursor-grabbing'
      )}
      {...sortable.attributes}
      {...sortable.listeners}
    >
      <span
        className={cn(
          'rounded p-0.5 text-text-tertiary transition-colors',
          columnSettingsItem.sortableDisabled && 'opacity-40',
          sortable.isDragging && 'text-text-primary'
        )}
      >
        <DotsSixVerticalIcon
          className={inDrawer ? 'size-5' : 'size-4'}
          weight="bold"
        />
      </span>
      <TruncateText
        className={cn(
          'flex-1 font-medium',
          inDrawer ? 'text-base' : 'text-sm',
          columnSettingsItem.column.visible
            ? 'text-text-primary'
            : 'text-text-tertiary'
        )}
      >
        {columnSettingsItem.column.header}
      </TruncateText>
      {}
    </div>
  );
}
