import { useState } from 'react';

import { ArrowCounterClockwise, Columns } from '@phosphor-icons/react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import {
  restrictToFirstScrollableAncestor,
  restrictToVerticalAxis
} from '@dnd-kit/modifiers';
import { useTranslation } from 'react-i18next';

import { ColumnSettingsItem } from './column-settings-item';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetTrigger
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useBreakpoint } from '@/hooks/common';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';
import { cn } from '@/utils/common';

interface ColumnSettingsPopoverProps {
  columnSettings: UseColumnSettingsReturn;
}

interface ColumnSettingsContentProps {
  columnSettings: UseColumnSettingsReturn;
  isMobile?: boolean;
}

function ColumnSettingsContent(props: ColumnSettingsContentProps) {
  const { t } = useTranslation();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 3
      }
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 5
      }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      props.columnSettings.reorderColumns(
        String(active.id),
        String(over.id)
      );
    }
  };

  const columnIds = props.columnSettings.columns.map((col) => col.id);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-border-default px-3 py-2.5">
        <span className="text-sm font-semibold text-text-primary">
          {t('common.dataTable.columnSettings')}
        </span>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="equal"
                  className="size-8"
                  onClick={props.columnSettings.resetToDefaults}
                >
                  <ArrowCounterClockwise
                    className="size-5 text-text-tertiary"
                    weight="bold"
                  />
                </Button>
              }
            />
            <TooltipContent>
              {t('common.dataTable.resetColumns')}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        modifiers={[restrictToVerticalAxis, restrictToFirstScrollableAncestor]}
      >
        <ScrollArea className={props.isMobile ? 'flex-1' : 'max-h-80'}>
          <div className="flex flex-col gap-1.5 p-2">
            <SortableContext
              items={columnIds}
              strategy={verticalListSortingStrategy}
            >
              {props.columnSettings.columns.map((column) => (
                <ColumnSettingsItem
                  key={column.id}
                  id={column.id}
                  header={column.header}
                  visible={column.visible}
                  onToggleVisibility={() =>
                    props.columnSettings.toggleVisibility(column.id)
                  }
                />
              ))}
            </SortableContext>
          </div>
        </ScrollArea>
      </DndContext>
      <div className="border-t border-border-default px-3 py-2">
        <p className="text-xs text-text-tertiary">
          {t('common.dataTable.dragToReorder')}
        </p>
      </div>
    </div>
  );
}

export function ColumnSettingsPopover(props: ColumnSettingsPopoverProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [isOpen, setIsOpen] = useState(false);

  const triggerButton = (
    <Button
      variant="secondary"
      size="equal"
      className={cn(
        'size-9',
        props.columnSettings.isSaving && 'animate-pulse'
      )}
    >
      <Columns className="size-4.5" weight="bold" />
    </Button>
  );

  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>{triggerButton}</SheetTrigger>
        <SheetContent side="bottom" className="p-0 h-[70vh]" showCloseButton={false} disableSwipe>
          <ColumnSettingsContent columnSettings={props.columnSettings} isMobile />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <TooltipProvider>
        <Tooltip>
          <PopoverTrigger asChild>
            <TooltipTrigger render={triggerButton} />
          </PopoverTrigger>
          <TooltipContent>{t('common.dataTable.columnSettings')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent align="end" className="w-72 p-0">
        <ColumnSettingsContent columnSettings={props.columnSettings} />
      </PopoverContent>
    </Popover>
  );
}
