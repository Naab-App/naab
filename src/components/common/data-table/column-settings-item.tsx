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
  onToggleVisibility?: () => void;
}

export function ColumnSettingsItem(props: ColumnSettingsItemProps) {
  const { t } = useTranslation();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: props.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 rounded-lg border bg-background-base px-2 py-2',
        isDragging
          ? 'border-border-primary shadow-lg relative'
          : 'border-border-default',
        !props.visible && !isDragging && 'opacity-50'
      )}
    >
      <div
        className="cursor-grab touch-none text-text-tertiary hover:text-text-secondary active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <DotsSixVertical className="size-5" weight="bold" />
      </div>
      <TruncateText
        className={cn(
          'flex-1 text-sm font-medium',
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
                className="size-8 shrink-0"
                onClick={props.onToggleVisibility}
              >
                {props.visible ? (
                  <Eye className="size-5 text-text-secondary" weight="bold" />
                ) : (
                  <EyeSlash
                    className="size-5 text-text-tertiary"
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
