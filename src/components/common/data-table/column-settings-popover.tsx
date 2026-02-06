import { useMemo, useRef, useState } from 'react';

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import type {
  DragCancelEvent,
  DragEndEvent,
  DragMoveEvent,
  DragStartEvent
} from '@dnd-kit/core';
import {
  restrictToFirstScrollableAncestor,
  restrictToVerticalAxis
} from '@dnd-kit/modifiers';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import {
  MagnifyingGlassIcon,
  SlidersHorizontalIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { ColumnSettingsItem } from './column-settings-item';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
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

function ColumnSettingsLoadingState() {
  return (
    <div className="flex flex-col">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={`column-settings-loading-${index}`}
          className="flex items-center gap-2 rounded-md px-2 py-1.5"
        >
          <Skeleton className="size-5 rounded-sm" />
          <Skeleton className="h-3.5 flex-1 rounded-sm" />
          <Skeleton className="size-7 rounded-sm" />
        </div>
      ))}
    </div>
  );
}

function ColumnSettingsContent(props: ColumnSettingsContentProps) {
  const { t } = useTranslation();
  const [searchValue, setSearchValue] = useState('');
  const scrollViewportRef = useRef<HTMLElement | null>(null);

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

  const normalizedSearch = searchValue.trim().toLowerCase();
  const filteredColumns = useMemo(() => {
    if (!normalizedSearch) {
      return props.columnSettings.columns;
    }

    return props.columnSettings.columns.filter((column) => {
      const normalizedHeader = column.header.toLowerCase();
      return (
        normalizedHeader.includes(normalizedSearch) ||
        column.id.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [props.columnSettings.columns, normalizedSearch]);

  const isReorderDisabled =
    props.columnSettings.isLoading || normalizedSearch.length > 0;

  const handleDragStart = (_event: DragStartEvent) => {
    const scrollAreaElement = document.querySelector<HTMLElement>(
      '[data-column-settings-scroll-area]'
    );
    scrollViewportRef.current =
      scrollAreaElement?.querySelector<HTMLElement>(
        '[data-slot="scroll-area-viewport"]'
      ) ?? null;
  };

  const handleDragMove = (event: DragMoveEvent) => {
    if (isReorderDisabled) {
      return;
    }

    const viewport = scrollViewportRef.current;
    if (!viewport) {
      return;
    }

    const translatedRect = event.active.rect.current.translated;
    if (!translatedRect) {
      return;
    }

    const viewportRect = viewport.getBoundingClientRect();
    const maxScrollTop = viewport.scrollHeight - viewport.clientHeight;
    if (maxScrollTop <= 0) {
      return;
    }

    const edgeThreshold = 36;
    let nextScrollTop = viewport.scrollTop;
    const distanceToBottom = viewportRect.bottom - translatedRect.bottom;
    const distanceToTop = translatedRect.top - viewportRect.top;

    if (distanceToBottom < edgeThreshold) {
      const intensity = 1 - Math.max(distanceToBottom, 0) / edgeThreshold;
      nextScrollTop += Math.ceil(4 + intensity * 14);
    } else if (distanceToTop < edgeThreshold) {
      const intensity = 1 - Math.max(distanceToTop, 0) / edgeThreshold;
      nextScrollTop -= Math.ceil(4 + intensity * 14);
    }

    const clampedScrollTop = Math.max(0, Math.min(maxScrollTop, nextScrollTop));

    if (clampedScrollTop !== viewport.scrollTop) {
      viewport.scrollTop = clampedScrollTop;
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    scrollViewportRef.current = null;

    if (isReorderDisabled) {
      return;
    }

    const { active, over } = event;
    if (over && active.id !== over.id) {
      props.columnSettings.reorderColumns(String(active.id), String(over.id));
    }
  };

  const handleDragCancel = (_event: DragCancelEvent) => {
    scrollViewportRef.current = null;
  };

  const columnIds = filteredColumns.map((col) => col.id);

  return (
    <div className="flex h-full flex-col pb-2">
      <div className="px-3 pt-3 pb-2">
        <Input
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          placeholder={t('common.dataTable.columnSearchPlaceholder')}
          className="h-9 text-sm"
          prefixIcon={
            <MagnifyingGlassIcon className="size-4.5" weight="regular" />
          }
          suffixIcon={
            searchValue ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="equal"
                      className="size-7"
                      onClick={() => setSearchValue('')}
                      aria-label={t('common.dataTable.clearColumnSearch')}
                    >
                      <XIcon
                        className="size-3.5 text-text-tertiary"
                        weight="bold"
                      />
                    </Button>
                  }
                />
                <TooltipContent>
                  {t('common.dataTable.clearColumnSearch')}
                </TooltipContent>
              </Tooltip>
            ) : undefined
          }
        />
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
        modifiers={[restrictToVerticalAxis, restrictToFirstScrollableAncestor]}
        autoScroll={false}
      >
        <ScrollArea
          data-column-settings-scroll-area
          className="max-h-96 flex-1 overscroll-y-contain"
        >
          <div className="px-1">
            {props.columnSettings.isLoading ? (
              <ColumnSettingsLoadingState />
            ) : filteredColumns.length === 0 ? (
              <div className="px-2 py-6 text-center text-sm text-text-tertiary">
                {t('common.dataTable.noMatchingColumns')}
              </div>
            ) : (
              <div className="flex flex-col">
                <SortableContext
                  items={columnIds}
                  strategy={verticalListSortingStrategy}
                >
                  {filteredColumns.map((column) => (
                    <ColumnSettingsItem
                      key={column.id}
                      id={column.id}
                      header={column.header}
                      visible={column.visible}
                      toggleDisabled={
                        column.visible && props.columnSettings.visibleCount <= 1
                      }
                      sortableDisabled={isReorderDisabled}
                      onToggleVisibility={() =>
                        props.columnSettings.setColumnVisibility(
                          column.id,
                          !column.visible
                        )
                      }
                    />
                  ))}
                </SortableContext>
              </div>
            )}
          </div>
        </ScrollArea>
      </DndContext>
    </div>
  );
}

export function ColumnSettingsPopover(props: ColumnSettingsPopoverProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <TooltipProvider>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="equal"
            className={cn(
              'relative min-w-10 max-md:px-3 transition-colors size-9 md:size-10',
              isOpen && 'border-primary/40 bg-background-elevated'
            )}
            aria-label={t('common.dataTable.columnSettings')}
          >
            <SlidersHorizontalIcon
              className="size-4.5 shrink-0"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-[calc(100vw-2rem)] p-0 overflow-hidden md:w-70"
        >
          <ColumnSettingsContent columnSettings={props.columnSettings} />
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  );
}
