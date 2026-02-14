import { useCallback, useMemo, useRef, useState } from 'react';

import type {
  DragCancelEvent,
  DragEndEvent,
  DragMoveEvent,
  DragStartEvent,
  Modifier
} from '@dnd-kit/core';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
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

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverClose,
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

import {
  ColumnSettingsItem,
  ColumnSettingsItemOverlay
} from './column-settings-item';

const VISIBLE_DROPPABLE_ID = 'visible-columns-zone';
const HIDDEN_DROPPABLE_ID = 'hidden-columns-zone';

interface ColumnSettingsPopoverProps {
  columnSettings: UseColumnSettingsReturn;
}

interface ColumnSettingsContentProps {
  columnSettings: UseColumnSettingsReturn;
}

interface ColumnGroupHeaderProps {
  title: string;
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
}

function ColumnGroupHeader(props: ColumnGroupHeaderProps) {
  return (
    <div className="flex items-center justify-between px-2 pt-2.5 pb-1">
      <span className="text-xs font-medium text-text-tertiary">
        {props.title}
      </span>
      <button
        type="button"
        className={cn(
          'text-xs font-medium text-primary transition-colors cursor-pointer',
          props.actionDisabled
            ? 'cursor-not-allowed opacity-40'
            : 'hover:text-primary/80'
        )}
        onClick={props.onAction}
        disabled={props.actionDisabled}
      >
        {props.actionLabel}
      </button>
    </div>
  );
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

interface DroppableColumnZoneProps {
  id: string;
  children: React.ReactNode;
}

function DroppableColumnZone(props: DroppableColumnZoneProps) {
  const { setNodeRef } = useDroppable({ id: props.id });
  return <div ref={setNodeRef}>{props.children}</div>;
}

function ColumnSettingsContent(props: ColumnSettingsContentProps) {
  const { t } = useTranslation();
  const [searchValue, setSearchValue] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const scrollViewportRef = useRef<HTMLElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);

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

  const visibleColumns = useMemo(
    () => filteredColumns.filter((col) => col.visible),
    [filteredColumns]
  );

  const hiddenColumns = useMemo(
    () => filteredColumns.filter((col) => !col.visible),
    [filteredColumns]
  );

  const isReorderDisabled =
    props.columnSettings.isLoading || normalizedSearch.length > 0;

  const restrictToListContainer: Modifier = useCallback(
    ({ transform, draggingNodeRect }) => {
      const container = listContainerRef.current;
      if (!container || !draggingNodeRect) {
        return { ...transform, x: 0 };
      }

      const containerRect = container.getBoundingClientRect();
      const scrollViewport = scrollViewportRef.current;
      const scrollTop = scrollViewport?.scrollTop ?? 0;

      const minY = containerRect.top - draggingNodeRect.top + scrollTop;
      const maxY =
        containerRect.bottom -
        draggingNodeRect.bottom +
        scrollTop -
        (scrollViewport
          ? scrollViewport.scrollHeight - scrollViewport.clientHeight
          : 0);

      const clampedY = Math.max(minY, Math.min(maxY, transform.y));

      return {
        ...transform,
        x: 0,
        y: clampedY
      };
    },
    []
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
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
    setActiveId(null);

    if (isReorderDisabled) {
      return;
    }

    const { active, over } = event;
    if (!over) return;

    const activeColumnId = String(active.id);
    const overId = String(over.id);

    const activeColumn = props.columnSettings.columns.find(
      (col) => col.id === activeColumnId
    );
    if (!activeColumn) return;

    if (overId === VISIBLE_DROPPABLE_ID) {
      if (!activeColumn.visible) {
        props.columnSettings.setColumnVisibility(activeColumnId, true);
      }
      return;
    }

    if (overId === HIDDEN_DROPPABLE_ID) {
      if (activeColumn.visible && props.columnSettings.visibleCount > 1) {
        props.columnSettings.setColumnVisibility(activeColumnId, false);
      }
      return;
    }

    const overColumn = props.columnSettings.columns.find(
      (col) => col.id === overId
    );
    if (!overColumn) return;

    if (activeColumn.visible !== overColumn.visible) {
      if (overColumn.visible) {
        props.columnSettings.setColumnVisibility(activeColumnId, true);
      } else if (props.columnSettings.visibleCount > 1) {
        props.columnSettings.setColumnVisibility(activeColumnId, false);
      }
    }

    if (activeColumn.visible && overColumn.visible && active.id !== over.id) {
      props.columnSettings.reorderColumns(activeColumnId, overId);
    }
  };

  const handleDragCancel = (_event: DragCancelEvent) => {
    scrollViewportRef.current = null;
    setActiveId(null);
  };

  const activeColumn = activeId
    ? props.columnSettings.columns.find((col) => col.id === activeId)
    : null;

  const visibleColumnIds = visibleColumns.map((col) => col.id);
  const hiddenColumnIds = hiddenColumns.map((col) => col.id);

  return (
    <div className="flex h-full flex-col">
      <div className="px-3 pt-2.5 pb-1.5">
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
        modifiers={[restrictToVerticalAxis, restrictToListContainer]}
        autoScroll={false}
      >
        <ScrollArea
          data-column-settings-scroll-area
          className="max-h-96 flex-1 overscroll-y-contain"
        >
          <div ref={listContainerRef} className="px-1 pb-1">
            {props.columnSettings.isLoading ? (
              <ColumnSettingsLoadingState />
            ) : filteredColumns.length === 0 ? (
              <div className="px-2 py-6 text-center text-sm text-text-tertiary">
                {t('common.dataTable.noMatchingColumns')}
              </div>
            ) : (
              <SortableContext
                items={[
                  ...visibleColumnIds,
                  ...hiddenColumnIds
                ]}
                strategy={verticalListSortingStrategy}
              >
                {visibleColumns.length > 0 && (
                  <DroppableColumnZone id={VISIBLE_DROPPABLE_ID}>
                    <ColumnGroupHeader
                      title={t('common.dataTable.shownInTable')}
                      actionLabel={t('common.dataTable.hideAllColumns')}
                      onAction={() =>
                        props.columnSettings.setAllVisibility(false)
                      }
                      actionDisabled={props.columnSettings.visibleCount <= 1}
                    />
                    {visibleColumns.map((column) => (
                      <ColumnSettingsItem
                        key={column.id}
                        id={column.id}
                        header={column.header}
                        visible={column.visible}
                        toggleDisabled={
                          column.visible &&
                          props.columnSettings.visibleCount <= 1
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
                  </DroppableColumnZone>
                )}
                {hiddenColumns.length > 0 && (
                  <DroppableColumnZone id={HIDDEN_DROPPABLE_ID}>
                    <ColumnGroupHeader
                      title={t('common.dataTable.hiddenFromTable')}
                      actionLabel={t('common.dataTable.showAllColumns')}
                      onAction={() =>
                        props.columnSettings.setAllVisibility(true)
                      }
                    />
                    {hiddenColumns.map((column) => (
                      <ColumnSettingsItem
                        key={column.id}
                        id={column.id}
                        header={column.header}
                        visible={column.visible}
                        toggleDisabled={false}
                        sortableDisabled={isReorderDisabled}
                        onToggleVisibility={() =>
                          props.columnSettings.setColumnVisibility(
                            column.id,
                            !column.visible
                          )
                        }
                      />
                    ))}
                  </DroppableColumnZone>
                )}
              </SortableContext>
            )}
          </div>
        </ScrollArea>
        <DragOverlay dropAnimation={null}>
          {activeColumn && (
            <ColumnSettingsItemOverlay
              header={activeColumn.header}
              visible={activeColumn.visible}
            />
          )}
        </DragOverlay>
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
            <SlidersHorizontalIcon className="size-4.5 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          showMobileCloseButton={false}
          className="w-[calc(100vw-2rem)] p-0 overflow-hidden md:w-70"
        >
          <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-border-default">
            <span className="text-base font-semibold text-text-primary">
              {t('common.dataTable.columnSettings')}
            </span>
            <PopoverClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="equal"
                className="size-8"
                aria-label={t('common.close')}
                onClick={() => setIsOpen(false)}
              >
                <XIcon className="size-4.5 text-text-secondary" weight="bold" />
              </Button>
            </PopoverClose>
          </div>
          <ColumnSettingsContent columnSettings={props.columnSettings} />
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  );
}
