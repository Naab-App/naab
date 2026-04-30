import type { CSSProperties } from 'react';
import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  ClientRect,
  DragCancelEvent,
  DragEndEvent,
  DragMoveEvent,
  DragStartEvent,
  Modifier
} from '@dnd-kit/core';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import type { Transform } from '@dnd-kit/utilities';
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { ColumnGroupHeader } from './column-group-header';
import { ColumnSettingsItem } from './column-settings-item';
import { ColumnSettingsItemOverlay } from './column-settings-item-overlay';
import { ColumnSettingsLoadingState } from './column-settings-loading-state';
import { useInDrawer } from '@/components/ui/drawer';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { UseColumnSettingsReturn } from '@/hooks/common/use-column-settings';

function clampTransformToBoundingRect(
  transform: Transform,
  rect: ClientRect,
  boundary: ClientRect
): Transform {
  const next = { ...transform };

  if (rect.top + transform.y <= boundary.top) {
    next.y = boundary.top - rect.top;
  } else if (rect.bottom + transform.y >= boundary.top + boundary.height) {
    next.y = boundary.top + boundary.height - rect.bottom;
  }

  if (rect.left + transform.x <= boundary.left) {
    next.x = boundary.left - rect.left;
  } else if (rect.right + transform.x >= boundary.left + boundary.width) {
    next.x = boundary.left + boundary.width - rect.right;
  }

  return next;
}

interface ColumnSettingsContentProps {
  columnSettings: UseColumnSettingsReturn;
}

export function ColumnSettingsContent(props: ColumnSettingsContentProps) {
  const { t } = useTranslation();
  const inDrawer = useInDrawer();
  const [activeColumnId, setActiveColumnId] = useState<string | null>(null);
  const [activeOverlayStyle, setActiveOverlayStyle] = useState<
    CSSProperties | undefined
  >(undefined);
  const [searchValue, setSearchValue] = useState('');
  const scrollViewportRef = useRef<HTMLElement | null>(null);
  const visibleReorderZoneRef = useRef<HTMLDivElement>(null);

  const columnSettingsDragModifiers = useMemo<Modifier[]>(() => {
    const restrictToVisibleReorderZone: Modifier = ({
      transform,
      activeNodeRect,
      draggingNodeRect
    }) => {
      const reorderZone = visibleReorderZoneRef.current;
      const rect = activeNodeRect ?? draggingNodeRect;
      if (!rect || !reorderZone) {
        return transform;
      }

      return clampTransformToBoundingRect(
        transform,
        rect,
        reorderZone.getBoundingClientRect()
      );
    };

    return [restrictToVerticalAxis, restrictToVisibleReorderZone];
  }, []);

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
  const activeColumn = useMemo(() => {
    if (!activeColumnId) {
      return null;
    }

    return (
      props.columnSettings.columns.find(
        (column) => column.id === activeColumnId
      ) ?? null
    );
  }, [activeColumnId, props.columnSettings.columns]);

  const handleDragStart = (event: DragStartEvent) => {
    const activeId = String(event.active.id);
    setActiveColumnId(activeId);

    const activeElement = document.querySelector<HTMLElement>(
      `[data-column-settings-item-id="${activeId}"]`
    );

    if (activeElement) {
      const computedStyle = window.getComputedStyle(activeElement);
      const width = activeElement.getBoundingClientRect().width;

      setActiveOverlayStyle({
        width,
        minWidth: computedStyle.minWidth
      });
    } else {
      setActiveOverlayStyle(undefined);
    }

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
    setActiveColumnId(null);
    setActiveOverlayStyle(undefined);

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
    setActiveColumnId(null);
    setActiveOverlayStyle(undefined);
  };

  const visibleColumnIds = visibleColumns.map((column) => column.id);
  const hiddenColumnIds = hiddenColumns.map((column) => column.id);

  return (
    <div className="flex h-full min-h-0 flex-col">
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
        modifiers={columnSettingsDragModifiers}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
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
                    <div ref={visibleReorderZoneRef}>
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
        {typeof document !== 'undefined'
          ? createPortal(
              <DragOverlay
                dropAnimation={null}
                modifiers={columnSettingsDragModifiers}
                className="outline-none ring-0"
                style={{ pointerEvents: 'auto' }}
              >
                {activeColumn ? (
                  <ColumnSettingsItemOverlay
                    header={activeColumn.header}
                    visible={activeColumn.visible}
                    inDrawer={inDrawer}
                    style={activeOverlayStyle}
                  />
                ) : null}
              </DragOverlay>,
              document.body
            )
          : null}
      </DndContext>
    </div>
  );
}
