import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  DotsSixVerticalIcon,
  EyeIcon,
  EyeSlashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { IconButton } from '@/components/ui/icon-button';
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
}

export function ColumnSettingsItem(props: ColumnSettingsItemProps) {
  const { t } = useTranslation();
  const { columnSettingsItem } = props;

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
      style={style}
      className={cn(
        'group flex items-center gap-2 rounded-md px-2 py-1.5 touch-none transition-colors',
        sortable.isDragging
          ? 'bg-background-surface'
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
        <DotsSixVerticalIcon className="size-4" weight="bold" />
      </span>
      <TruncateText
        className={cn(
          'flex-1 text-sm font-medium',
          columnSettingsItem.column.visible
            ? 'text-text-primary'
            : 'text-text-tertiary'
        )}
      >
        {columnSettingsItem.column.header}
      </TruncateText>
      <IconButton
        variant="ghost"
        size="equal"
        className={cn(
          'size-7 shrink-0 rounded-sm p-0',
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
            <EyeIcon className="size-3.5 text-text-secondary" weight="bold" />
          ) : (
            <EyeSlashIcon
              className="size-3.5 text-text-tertiary"
              weight="bold"
            />
          )
        }
      />
    </div>
  );
}
