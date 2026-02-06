import { useState } from 'react';

import { ArrowCounterClockwise, Columns } from '@phosphor-icons/react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import {
  restrictToVerticalAxis,
  restrictToWindowEdges
} from '@dnd-kit/modifiers';
import { useTranslation } from 'react-i18next';

import {
  ColumnSettingsItem,
  ColumnSettingsItemOverlay
} from './column-settings-item';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';
import { cn } from '@/utils/common';

interface ColumnSettingsPopoverProps {
  columnSettings: UseColumnSettingsReturn;
}

interface ColumnSettingsContentProps {
  columnSettings: UseColumnSettingsReturn;
}

function ColumnSettingsContent(props: ColumnSettingsContentProps) {
  const { t } = useTranslation();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5
      }
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150,
        tolerance: 5
      }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (over && active.id !== over.id) {
      props.columnSettings.reorderColumns(
        String(active.id),
        String(over.id)
      );
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  const columnIds = props.columnSettings.columns.map((col) => col.id);
  const activeColumn = activeId
    ? props.columnSettings.columns.find((col) => col.id === activeId)
    : null;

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
                  className="size-7"
                  onClick={props.columnSettings.resetToDefaults}
                >
                  <ArrowCounterClockwise
                    className="size-4 text-text-tertiary"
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
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
        modifiers={[restrictToVerticalAxis]}
      >
        <ScrollArea className="max-h-72 md:max-h-72 flex-1">
          <div className="flex flex-col gap-1 p-2">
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
        <DragOverlay
          modifiers={[restrictToWindowEdges]}
          dropAnimation={{
            duration: 200,
            easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)'
          }}
        >
          {activeColumn ? (
            <ColumnSettingsItemOverlay
              header={activeColumn.header}
              visible={activeColumn.visible}
            />
          ) : null}
        </DragOverlay>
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
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <TooltipProvider>
        <Tooltip>
          <PopoverTrigger asChild>
            <TooltipTrigger
              render={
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
              }
            />
          </PopoverTrigger>
          <TooltipContent>
            {t('common.dataTable.columnSettings')}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent align="end" className="md:w-72 p-0">
        <ColumnSettingsContent columnSettings={props.columnSettings} />
      </PopoverContent>
    </Popover>
  );
}
