import { DotsSixVertical, Eye, EyeSlash } from '@phosphor-icons/react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

interface ColumnSettingsItemProps {
  id: string;
  header: string;
  visible: boolean;
  onToggleVisibility: () => void;
}

export function ColumnSettingsItem(props: ColumnSettingsItemProps) {
  const { t } = useTranslation();

  const sortable = useSortable({ id: props.id });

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
        'flex items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors',
        sortable.isDragging
          ? 'border-border-primary bg-background-surface shadow-lg ring-1 ring-primary/20'
          : 'border-border-default bg-background-base hover:border-border-secondary',
        !props.visible && !sortable.isDragging && 'opacity-60'
      )}
    >
      <button
        type="button"
        className={cn(
          'cursor-grab touch-none rounded p-0.5 text-text-tertiary transition-colors hover:text-text-secondary active:cursor-grabbing',
          sortable.isDragging && 'cursor-grabbing text-text-primary'
        )}
        {...sortable.attributes}
        {...sortable.listeners}
      >
        <DotsSixVertical className="size-4" weight="bold" />
      </button>
      <TruncateText
        className={cn(
          'flex-1 text-sm',
          props.visible ? 'text-text-primary' : 'text-text-tertiary'
        )}
      >
        {props.header}
      </TruncateText>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                className="size-7 shrink-0"
                onClick={props.onToggleVisibility}
              >
                {props.visible ? (
                  <Eye
                    className="size-4 text-text-secondary"
                    weight="bold"
                  />
                ) : (
                  <EyeSlash
                    className="size-4 text-text-tertiary"
                    weight="bold"
                  />
                )}
              </Button>
            }
          />
          <TooltipContent>
            {props.visible
              ? t('common.dataTable.hideColumn')
              : t('common.dataTable.showColumn')}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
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
    <div className="flex items-center gap-2 rounded-lg border border-border-primary bg-background-surface px-2 py-1.5 shadow-xl ring-1 ring-primary/20">
      <div className="cursor-grabbing rounded p-0.5 text-text-primary">
        <DotsSixVertical className="size-4" weight="bold" />
      </div>
      <span
        className={cn(
          'flex-1 truncate text-sm',
          props.visible ? 'text-text-primary' : 'text-text-tertiary'
        )}
      >
        {props.header}
      </span>
      <div className="size-7 shrink-0 flex items-center justify-center">
        {props.visible ? (
          <Eye className="size-4 text-text-secondary" weight="bold" />
        ) : (
          <EyeSlash className="size-4 text-text-tertiary" weight="bold" />
        )}
      </div>
    </div>
  );
}
