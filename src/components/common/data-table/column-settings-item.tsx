import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DotsSixVertical, Eye, EyeIcon, EyeSlash, EyeSlashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common';

interface ColumnSettingsItemProps {
  id: string;
  header: string;
  visible: boolean;
  toggleDisabled?: boolean;
  sortableDisabled?: boolean;
  onToggleVisibility: () => void;
}

export function ColumnSettingsItem(props: ColumnSettingsItemProps) {
  const { t } = useTranslation();

  const sortable = useSortable({
    id: props.id,
    disabled: props.sortableDisabled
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
          ? 'bg-background-surface border border-subtle'
          : 'hover:bg-background-surface/80',
        !props.visible && !sortable.isDragging && 'opacity-60',
        props.sortableDisabled
          ? 'cursor-default'
          : 'cursor-grab active:cursor-grabbing'
      )}
      {...sortable.attributes}
      {...sortable.listeners}
    >
      <span
        className={cn(
          'rounded p-0.5 text-text-tertiary/60 transition-colors',
          props.sortableDisabled && 'opacity-40',
          sortable.isDragging && 'text-text-primary'
        )}
      >
        <DotsSixVertical className="size-4" weight="bold" />
      </span>
      <TruncateText
        className={cn(
          'flex-1 text-sm font-medium',
          props.visible ? 'text-text-primary' : 'text-text-tertiary'
        )}
      >
        {props.header}
      </TruncateText>
      <Button
        variant="ghost"
        size="equal"
        className={cn(
          'size-7 shrink-0 rounded-sm p-0',
          props.toggleDisabled && 'opacity-60'
        )}
        onClick={(e) => {
          e.stopPropagation();
          props.onToggleVisibility();
        }}
        disabled={props.toggleDisabled}
        aria-label={
          props.visible
            ? t('common.dataTable.hideColumn')
            : t('common.dataTable.showColumn')
        }
      >
        {props.visible ? (
          <EyeIcon className="size-3.5 text-text-secondary" weight="bold" />
        ) : (
          <EyeSlashIcon className="size-3.5 text-text-tertiary" weight="bold" />
        )}
      </Button>
    </div>
  );
}

interface ColumnSettingsItemOverlayProps {
  header: string;
  visible: boolean;
}

export function ColumnSettingsItemOverlay(
  props: ColumnSettingsItemOverlayProps
) {
  return (
    <div className="flex items-center gap-2 rounded-md bg-background-surface px-2 py-1.5 shadow-md ring-1 ring-border-default">
      <div className="cursor-grabbing rounded p-0.5 text-text-secondary">
        <DotsSixVertical className="size-4" weight="bold" />
      </div>
      <TruncateText
        className={cn(
          'flex-1 text-sm font-medium',
          props.visible ? 'text-text-primary' : 'text-text-tertiary'
        )}
      >
        {props.header}
      </TruncateText>
      <div className="size-7 shrink-0 flex items-center justify-center rounded-sm">
        {props.visible ? (
          <Eye className="size-4.5 text-text-secondary" weight="bold" />
        ) : (
          <EyeSlash className="size-4.5 text-text-tertiary" weight="bold" />
        )}
      </div>
    </div>
  );
}
