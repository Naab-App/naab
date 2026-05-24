import type { ChangeEvent, CSSProperties, RefObject } from 'react';
import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  ClientRect,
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
import { ColumnSettingsItem } from './column-settings-item';
import { ColumnSettingsItemOverlay } from './column-settings-item-overlay';
import { ColumnSettingsLoadingState } from './column-settings-loading-state';
import { TruncateText } from '@/components/common/truncate-text';
import { useInDrawer } from '@/components/ui/drawer';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';

const SCROLL_EDGE_THRESHOLD = 36;

function clampVerticalTransform(
  transform: Transform,
  rect: ClientRect,
  boundary: ClientRect
): Transform {
  if (rect.top + transform.y < boundary.top) {
    return { ...transform, y: boundary.top - rect.top };
  }

  if (rect.bottom + transform.y > boundary.top + boundary.height) {
    return { ...transform, y: boundary.top + boundary.height - rect.bottom };
  }

  return transform;
}

function restrictToVisibleReorderZone(
  reorderZoneRef: RefObject<HTMLDivElement | null>
): Modifier {
  return ({ transform, activeNodeRect, draggingNodeRect }) => {
    const rect = activeNodeRect ?? draggingNodeRect;
    const reorderZone = reorderZoneRef.current;

    if (!rect || !reorderZone) {
      return transform;
    }

    return clampVerticalTransform(
      transform,
      rect,
      reorderZone.getBoundingClientRect()
    );
  };
}

interface ColumnSettingsContentProps {
  columnSettings: ColumnSettingsResultHook;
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
  const reorderZoneRef = useRef<HTMLDivElement>(null);

  const columnSettingsDragModifiers = useMemo<Modifier[]>(
    () => [restrictToVerticalAxis, restrictToVisibleReorderZone(reorderZoneRef)],
    []
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 }
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 }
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

  const activeColumn =
    activeColumnId === null
      ? null
      : (props.columnSettings.columns.find(
          (column) => column.id === activeColumnId
        ) ?? null);

  const endDragSession = () => {
    scrollViewportRef.current = null;
    setActiveColumnId(null);
    setActiveOverlayStyle(undefined);
  };

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchValue(event.target.value);
  };

  const clearSearch = () => {
    setSearchValue('');
  };

  const handleDragStart = (event: DragStartEvent) => {
    const activeId = String(event.active.id);
    setActiveColumnId(activeId);

    const activeElement = document.querySelector<HTMLElement>(
      `[data-column-settings-item-id="${activeId}"]`
    );

    setActiveOverlayStyle(
      activeElement
        ? { width: activeElement.getBoundingClientRect().width }
        : undefined
    );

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
    const translatedRect = event.active.rect.current.translated;

    if (!viewport || !translatedRect) {
      return;
    }

    const maxScrollTop = viewport.scrollHeight - viewport.clientHeight;
    if (maxScrollTop <= 0) {
      return;
    }

    const viewportRect = viewport.getBoundingClientRect();
    const distanceToBottom = viewportRect.bottom - translatedRect.bottom;
    const distanceToTop = translatedRect.top - viewportRect.top;
    let nextScrollTop = viewport.scrollTop;

    if (distanceToBottom < SCROLL_EDGE_THRESHOLD) {
      const intensity =
        1 - Math.max(distanceToBottom, 0) / SCROLL_EDGE_THRESHOLD;
      nextScrollTop += Math.ceil(4 + intensity * 14);
    } else if (distanceToTop < SCROLL_EDGE_THRESHOLD) {
      const intensity = 1 - Math.max(distanceToTop, 0) / SCROLL_EDGE_THRESHOLD;
      nextScrollTop -= Math.ceil(4 + intensity * 14);
    }

    const clampedScrollTop = Math.max(0, Math.min(maxScrollTop, nextScrollTop));

    if (clampedScrollTop !== viewport.scrollTop) {
      viewport.scrollTop = clampedScrollTop;
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    endDragSession();

    if (isReorderDisabled) {
      return;
    }

    const { active, over } = event;
    if (over && active.id !== over.id) {
      props.columnSettings.reorderColumns(String(active.id), String(over.id));
    }
  };

  const searchClearButton = searchValue ? (
    <IconButton
      variant="ghost"
      size={inDrawer ? 'iconSm' : 'iconXs'}
      icon={XIcon}
      iconProps={{
        className: inDrawer ? 'size-4 text-text-tertiary' : 'size-3.5 text-text-tertiary',
        weight: 'bold'
      }}
      tooltip={t('common.dataTable.clearColumnSearch')}
      onClick={clearSearch}
    />
  ) : undefined;

  const searchInput = (
    <Input
      value={searchValue}
      size={inDrawer ? '3xl' : 'md'}
      variant={inDrawer ? 'ghost' : undefined}
      onChange={handleSearchChange}
      placeholder={t('common.dataTable.columnSearchPlaceholder')}
      prefixIcon={
        <MagnifyingGlassIcon
          className={inDrawer ? 'size-5' : 'size-4.5'}
          weight="regular"
        />
      }
      suffixIcon={searchClearButton}
    />
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      {inDrawer ? (
        searchInput
      ) : (
        <div className="px-3 pt-2.5 pb-1.5">{searchInput}</div>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={columnSettingsDragModifiers}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onDragCancel={endDragSession}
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
                <TruncateText>
                  {t('common.dataTable.noMatchingColumns')}
                </TruncateText>
              </div>
            ) : (
              <div ref={reorderZoneRef}>
                <SortableContext
                  items={filteredColumns.map((column) => column.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {filteredColumns.map((column) => (
                    <ColumnSettingsItem
                      key={column.id}
                      inDrawer={inDrawer}
                      columnSettingsItem={{
                        column,
                        sortableDisabled: isReorderDisabled
                      }}
                    />
                  ))}
                </SortableContext>
              </div>
            )}
          </div>
        </ScrollArea>
        {createPortal(
          <DragOverlay
            dropAnimation={null}
            modifiers={columnSettingsDragModifiers}
            className="outline-none ring-0"
            style={{ pointerEvents: 'auto' }}
          >
            {activeColumn ? (
              <ColumnSettingsItemOverlay
                header={activeColumn.header}
                inDrawer={inDrawer}
                style={activeOverlayStyle}
              />
            ) : null}
          </DragOverlay>,
          document.body
        )}
      </DndContext>
    </div>
  );
}
