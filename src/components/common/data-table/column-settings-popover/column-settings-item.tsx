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
      {/* Temporarily disabled: per-column hide/show control
      <IconButton
        variant="ghost"
        size="equal"
        className={cn(
          'shrink-0 rounded-sm p-0 ms-auto',
          inDrawer ? 'size-9' : 'size-7',
          columnSettingsItem.toggleDisabled && 'opacity-60'
        )}
        onClick={(e) => {
          e.stopPropagation();
          columnSettingsItem.onToggleVisibility();
        }}
        tooltip={
          columnSettingsItem.column.visible
            ? t('common.dataTable.hideColumn')
            : t('common.dataTable.showColumn')
        }
        icon={
          columnSettingsItem.column.visible ? (
            <EyeIcon
              className={cn(
                'text-text-secondary',
                inDrawer ? 'size-4.5' : 'size-3.5'
              )}
              weight="bold"
            />
          ) : (
            <EyeSlashIcon
              className={cn(
                'text-text-tertiary',
                inDrawer ? 'size-4.5' : 'size-3.5'
              )}
              weight="bold"
            />
          )
        }
      />
      */}
    </div>
  );
}
