import { type ReactNode, useCallback, useEffect, useState } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useVirtualizer } from '@tanstack/react-virtual';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import {
  DialogWrapperActions,
  DialogWrapperHeader
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  Dialog,
  DialogContent,
  useDialog
} from '@/components/dialogts/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/common/cn';

interface DialogListWrapperProps<T extends { id: string }> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  titleExtra?: ReactNode;
  icon: Icon;
  items: T[];
  renderItem: (props: { item: T; isPendingItem: boolean }) => ReactNode;
  renderRow?: (props: {
    item: T;
    style: React.CSSProperties;
    children: ReactNode;
  }) => ReactNode;
  onItemSelect: (item: T) => void;
  isLoading: boolean;
  isFetching?: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  emptyMessage?: string;
  emptyState?: ReactNode;
  searchPlaceholder?: string;
  estimateSize?: number;
  maxWidth?: string;
  action?: ReactNode;
  cancelLabel?: string;
  confirmLabel?: string;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  selectFirstItemOnEnter?: boolean;
}

interface DialogListContentProps<T extends { id: string }> {
  open: boolean;
  selectFirstItemOnEnter: boolean;
  title: string;
  titleExtra?: ReactNode;
  icon: Icon;
  items: T[];
  renderItem: (props: { item: T; isPendingItem: boolean }) => ReactNode;
  renderRow?: (props: {
    item: T;
    style: React.CSSProperties;
    children: ReactNode;
  }) => ReactNode;
  pendingItemId: string | null;
  onSelect: (item: T) => void;
  isLoading: boolean;
  isFetching?: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  emptyMessage?: string;
  emptyState?: ReactNode;
  searchPlaceholder?: string;
  estimateSize?: number;
  maxWidth?: string;
  action?: ReactNode;
  cancelLabel?: string;
  confirmLabel?: string;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
}

const SCROLL_THRESHOLD = 0.8;

function DialogListContent<T extends { id: string }>(
  props: DialogListContentProps<T>
) {
  const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(
    null
  );
  const { isMobile } = useDialog();

  const maxWidth = props.maxWidth ?? 'md:max-w-[480px]';
  const estimateSize = props.estimateSize ?? 56;
  const hasFooter = !!(props.cancelLabel && props.confirmLabel);

  const virtualizer = useVirtualizer({
    count: props.items.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => estimateSize,
    overscan: 5,
    paddingStart: 8,
    paddingEnd: 8
  });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = props;
  const isFetching = props.isFetching ?? false;

  useHotkey(
    'Enter',
    (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented) {
        return;
      }

      const firstItem = props.items[0];
      if (
        !firstItem ||
        props.pendingItemId !== null ||
        props.isLoading ||
        isFetching
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      props.onSelect(firstItem);
    },
    {
      enabled:
        props.open &&
        props.selectFirstItemOnEnter &&
        !props.isLoading &&
        props.items.length > 0 &&
        props.pendingItemId === null &&
        !isFetching,
      ignoreInputs: false,
      preventDefault: false,
      stopPropagation: false
    }
  );

  const handleScroll = useCallback(() => {
    if (!scrollElement || !hasNextPage || isFetchingNextPage) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollElement;
    if ((scrollTop + clientHeight) / scrollHeight > SCROLL_THRESHOLD) {
      void fetchNextPage();
    }
  }, [scrollElement, hasNextPage, isFetchingNextPage, fetchNextPage]);

  useEffect(() => {
    if (!scrollElement) return;
    scrollElement.addEventListener('scroll', handleScroll);

    return () => scrollElement.removeEventListener('scroll', handleScroll);
  }, [scrollElement, handleScroll]);

  return (
    <DialogContent
      className={cn(maxWidth, 'gap-0 p-0 overflow-hidden')}
      showCloseButton
    >
      <DialogWrapperHeader
        title={props.title}
        icon={props.icon}
        titleExtra={props.titleExtra}
      />
      <div className="shrink-0 px-4 flex items-center gap-2">
        <Input
          {...(isMobile
            ? { size: '3xl' as const, variant: 'ghost' as const }
            : {})}
          className="flex-1 min-w-0"
          value={props.searchQuery}
          onChange={(e) => props.onSearchChange(e.target.value)}
          placeholder={props.searchPlaceholder}
          prefixIcon={
            <MagnifyingGlassIcon className="size-5" weight="regular" />
          }
          suffixIcon={
            props.isFetching ? (
              <LoadingSpinner
                removePadding
                className="size-4 text-text-tertiary"
              />
            ) : undefined
          }
          autoFocus
        />
        {props.action}
      </div>
      <div
        ref={setScrollElement}
        className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain max-h-[408px]"
      >
        {props.isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner removePadding className="size-5" />
          </div>
        ) : props.items.length === 0 ? (
          props.emptyState ? (
            <div className="flex items-center justify-center py-12 px-6">
              {props.emptyState}
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-text-secondary">
              {props.emptyMessage}
            </div>
          )
        ) : (
          <>
            <div
              className="relative w-full"
              style={{ height: `${virtualizer.getTotalSize()}px` }}
            >
              {virtualizer.getVirtualItems().map((virtualItem) => {
                const item = props.items[virtualItem.index];
                if (!item) return null;
                const isPendingItem = props.pendingItemId === item.id;
                const itemContent = props.renderItem({ item, isPendingItem });
                const itemStyle = {
                  height: `${virtualItem.size}px`,
                  transform: `translateY(${virtualItem.start}px)`
                };

                if (props.renderRow) {
                  return (
                    <div key={item.id}>
                      {props.renderRow({
                        item,
                        style: itemStyle,
                        children: itemContent
                      })}
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => props.onSelect(item)}
                    disabled={props.pendingItemId !== null}
                    style={itemStyle}
                    className="absolute inset-x-1 top-0 flex min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-lg px-3 py-2 transition-colors hover:bg-secondary/40 disabled:cursor-default"
                  >
                    {itemContent}
                  </button>
                );
              })}
            </div>
            {props.isFetchingNextPage && (
              <div className="flex items-center justify-center gap-2 py-3 text-sm text-text-secondary">
                <LoadingSpinner removePadding className="size-4" />
              </div>
            )}
          </>
        )}
      </div>
      {hasFooter && (
        <DialogWrapperActions
          cancelLabel={props.cancelLabel}
          confirmLabel={props.confirmLabel}
          onConfirm={props.onConfirm}
          confirmDisabled={props.confirmDisabled}
        />
      )}
    </DialogContent>
  );
}

export function DialogListWrapper<T extends { id: string }>(
  props: DialogListWrapperProps<T>
) {
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);

  useEffect(() => {
    if (props.open) {
      setPendingItemId(null);
    }
  }, [props.open]);

  const { onItemSelect } = props;

  const handleSelect = useCallback(
    (item: T) => {
      setPendingItemId(item.id);
      onItemSelect(item);
    },
    [onItemSelect]
  );

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogListContent
        open={props.open}
        selectFirstItemOnEnter={props.selectFirstItemOnEnter ?? false}
        title={props.title}
        titleExtra={props.titleExtra}
        icon={props.icon}
        items={props.items}
        renderItem={props.renderItem}
        renderRow={props.renderRow}
        isLoading={props.isLoading}
        isFetching={props.isFetching}
        isFetchingNextPage={props.isFetchingNextPage}
        hasNextPage={props.hasNextPage}
        fetchNextPage={props.fetchNextPage}
        searchQuery={props.searchQuery}
        onSearchChange={props.onSearchChange}
        emptyMessage={props.emptyMessage}
        emptyState={props.emptyState}
        searchPlaceholder={props.searchPlaceholder}
        estimateSize={props.estimateSize}
        maxWidth={props.maxWidth}
        pendingItemId={pendingItemId}
        onSelect={handleSelect}
        action={props.action}
        cancelLabel={props.cancelLabel}
        confirmLabel={props.confirmLabel}
        onConfirm={props.onConfirm}
        confirmDisabled={props.confirmDisabled}
      />
    </Dialog>
  );
}
