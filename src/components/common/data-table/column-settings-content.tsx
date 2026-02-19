import { useMemo, useRef, useState } from 'react';
import type {
  DragCancelEvent,
  DragEndEvent,
  DragMoveEvent,
  DragStartEvent
} from '@dnd-kit/core';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors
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
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { ColumnGroupHeader } from './column-group-header';
import { ColumnSettingsItem } from './column-settings-item';
import { ColumnSettingsLoadingState } from './column-settings-loading-state';
import { useInDrawer } from '@/components/ui/drawer';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';

interface ColumnSettingsContentProps {
  columnSettings: UseColumnSettingsReturn;
}

export function ColumnSettingsContent(props: ColumnSettingsContentProps) {
  const { t } = useTranslation();
  const inDrawer = useInDrawer();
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

  const visibleColumns = useMemo(
    () => filteredColumns.filter((column) => column.visible),
    [filteredColumns]
  );

  const hiddenColumns = useMemo(
    () => filteredColumns.filter((column) => !column.visible),
    [filteredColumns]
  );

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

  const visibleColumnIds = visibleColumns.map((column) => column.id);
  const hiddenColumnIds = hiddenColumns.map((column) => column.id);

  return (
    <div className="flex h-full flex-col">
      {inDrawer ? (
        <Input
          value={searchValue}
          variant="ghost"
          size="3xl"
          onChange={(event) => setSearchValue(event.target.value)}
          placeholder={t('common.dataTable.columnSearchPlaceholder')}
          prefixIcon={
            <MagnifyingGlassIcon className="size-5" weight="regular" />
          }
          suffixIcon={
            searchValue ? (
              <IconButton
                variant="ghost"
                size="iconSm"
                icon={XIcon}
                iconProps={{
                  className: 'size-4 text-text-tertiary',
                  weight: 'bold'
                }}
                tooltip={t('common.dataTable.clearColumnSearch')}
                onClick={() => setSearchValue('')}
              />
            ) : undefined
          }
        />
      ) : (
        <div className="px-3 pt-2.5 pb-1.5">
          <Input
            value={searchValue}
            size="md"
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder={t('common.dataTable.columnSearchPlaceholder')}
            prefixIcon={
              <MagnifyingGlassIcon className="size-4.5" weight="regular" />
            }
            suffixIcon={
              searchValue ? (
                <IconButton
                  variant="ghost"
                  size="iconXs"
                  icon={XIcon}
                  iconProps={{
                    className: 'size-3.5 text-text-tertiary',
                    weight: 'bold'
                  }}
                  tooltip={t('common.dataTable.clearColumnSearch')}
                  onClick={() => setSearchValue('')}
                />
              ) : undefined
            }
          />
        </div>
      )}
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
          data-vaul-no-drag=""
          className="max-h-96 flex-1 overscroll-y-contain"
        >
          <div className="px-1 pb-1">
            {props.columnSettings.isLoading ? (
              <ColumnSettingsLoadingState />
            ) : filteredColumns.length === 0 ? (
              <div className="px-2 py-6 text-center text-sm text-text-tertiary">
                {t('common.dataTable.noMatchingColumns')}
              </div>
            ) : (
              <>
                {visibleColumns.length > 0 && (
                  <div>
                    <ColumnGroupHeader
                      title={t('common.dataTable.shownInTable')}
                      actionLabel={t('common.dataTable.hideAllColumns')}
                      onAction={() =>
                        props.columnSettings.setAllVisibility(false)
                      }
                      actionDisabled={
                        props.columnSettings.visibleCount <=
                        props.columnSettings.minVisibleColumns
                      }
                    />
                    <SortableContext
                      items={visibleColumnIds}
                      strategy={verticalListSortingStrategy}
                    >
                      {visibleColumns.map((column) => (
                        <ColumnSettingsItem
                          key={column.id}
                          inDrawer={inDrawer}
                          columnSettingsItem={{
                            column,
                            toggleDisabled:
                              column.visible &&
                              props.columnSettings.visibleCount <=
                                props.columnSettings.minVisibleColumns,
                            sortableDisabled: isReorderDisabled,
                            onToggleVisibility: () =>
                              props.columnSettings.setColumnVisibility(
                                column.id,
                                !column.visible
                              )
                          }}
                        />
                      ))}
                    </SortableContext>
                  </div>
                )}
                {hiddenColumns.length > 0 && (
                  <div>
                    <ColumnGroupHeader
                      title={t('common.dataTable.hiddenFromTable')}
                      actionLabel={t('common.dataTable.showAllColumns')}
                      onAction={() =>
                        props.columnSettings.setAllVisibility(true)
                      }
                    />
                    <SortableContext
                      items={hiddenColumnIds}
                      strategy={verticalListSortingStrategy}
                    >
                      {hiddenColumns.map((column) => (
                        <ColumnSettingsItem
                          key={column.id}
                          inDrawer={inDrawer}
                          columnSettingsItem={{
                            column,
                            toggleDisabled: false,
                            sortableDisabled: true,
                            onToggleVisibility: () =>
                              props.columnSettings.setColumnVisibility(
                                column.id,
                                !column.visible
                              )
                          }}
                        />
                      ))}
                    </SortableContext>
                  </div>
                )}
              </>
            )}
          </div>
        </ScrollArea>
      </DndContext>
    </div>
  );
}
