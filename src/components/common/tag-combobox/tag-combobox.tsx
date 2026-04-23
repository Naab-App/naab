import {
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  TagComboboxHighlightContextValue,
  TagComboboxRenderOptionContext,
  TagComboboxRenderTagContext
} from '@/@types/common/components/tag-combobox/tag-combobox';
import { CheckIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import {
  type UseTagComboboxOptions,
  getTagComboboxDefaultSearchableText,
  useTagCombobox
} from './use-tag-combobox';
import { useTagComboboxListHighlight } from './use-tag-combobox-list-highlight';
import { TruncateText } from '@/components/common/truncate-text';
import {
  FloatingListSlabLayer,
  isSlabOverItem
} from '@/components/ui/floating-list-slab';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

export type {
  TagComboboxRenderOptionContext,
  TagComboboxRenderTagContext
} from '@/@types/common/components/tag-combobox/tag-combobox';

const TagComboboxHighlightContext =
  createContext<TagComboboxHighlightContextValue | null>(null);

export interface TagComboboxProps<T> extends UseTagComboboxOptions<T> {
  placeholder: string;
  emptyLabel: string;
  noMatchLabel: string;
  disabled?: boolean;
  renderTag: (item: T, ctx: TagComboboxRenderTagContext) => ReactNode;
  renderOption?: (item: T, ctx: TagComboboxRenderOptionContext) => ReactNode;
}

function TagComboboxOptionSurface(props: {
  itemKey: string | number;
  onRequestHighlight: () => void;
  children: (isUnderSlab: boolean) => ReactNode;
}) {
  const highlightContext = useContext(TagComboboxHighlightContext);

  const onMouseEnter = useCallback(() => {
    props.onRequestHighlight();
  }, [props]);

  const slab = highlightContext?.slab ?? null;
  const keyStr = String(props.itemKey);
  const isUnderSlab = isSlabOverItem(slab, keyStr);

  return (
    <div
      data-tag-combobox-option={String(props.itemKey)}
      onMouseEnter={onMouseEnter}
      className="relative z-10 w-full rounded-sm transition-none"
    >
      {props.children(isUnderSlab)}
    </div>
  );
}

export function TagCombobox<T>(props: TagComboboxProps<T>) {
  const {
    placeholder,
    emptyLabel,
    noMatchLabel,
    disabled,
    renderTag,
    renderOption,
    ...comboboxOptions
  } = props;

  const c = useTagCombobox(comboboxOptions);
  const [listContainerElement, setListContainerElement] =
    useState<HTMLDivElement | null>(null);
  const popoverPanelRef = useRef<HTMLDivElement | null>(null);

  const handleListContainerRef = useCallback((node: HTMLDivElement | null) => {
    setListContainerElement(node);
  }, []);

  const {
    slabHighlight,
    highlightedIndexRef,
    requestHighlightForRow,
    onArrowDown,
    onArrowUp
  } = useTagComboboxListHighlight<T>({
    isOpen: c.isOpen,
    search: c.search,
    filteredItems: c.filteredItems,
    getItemId: c.getItemId,
    listContainerElement
  });

  const highlightContextValue = useMemo(
    () => ({
      slab: slabHighlight
    }),
    [slabHighlight]
  );

  const getOptionLabel = (item: T) =>
    comboboxOptions.getSearchableText
      ? comboboxOptions.getSearchableText(item)
      : getTagComboboxDefaultSearchableText(item);

  const defaultRenderOption = (
    item: T,
    ctx: TagComboboxRenderOptionContext
  ) => (
    <button
      type="button"
      onClick={ctx.onSelect}
      className={cn(
        'flex min-w-0 w-full cursor-pointer items-center gap-2 rounded-sm bg-transparent px-2 py-2.5 text-sm outline-hidden select-none transition-[color] duration-200 overflow-hidden',
        'text-text-secondary [&_span]:text-inherit',
        ctx.selected && 'text-text-primary',
        ctx.isUnderSlab && 'text-secondary-foreground',
        ctx.selected && ctx.isUnderSlab && 'text-secondary-foreground'
      )}
    >
      <TruncateText as="span" className="min-w-0 flex-1 text-start">
        {getOptionLabel(item)}
      </TruncateText>
      {ctx.selected && (
        <CheckIcon
          className="size-4 shrink-0 ms-auto text-current"
          weight="bold"
        />
      )}
    </button>
  );

  const renderOptionRow = renderOption ?? defaultRenderOption;

  const handleOpenChange = useCallback(
    (open: boolean) => {
      c.handleOpenChange(open);
    },
    [c.handleOpenChange]
  );

  const handleTagStripFocusCapture = useCallback(
    (event: FocusEvent<HTMLDivElement>) => {
      if (disabled || !c.isOpen) {
        return;
      }

      const next = event.target;
      if (!(next instanceof Element)) {
        return;
      }

      if (next.closest('[data-tag-combobox-tag]')) {
        handleOpenChange(false);
      }
    },
    [disabled, c.isOpen, handleOpenChange]
  );

  const handleTagStripKeyDownCapture = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Enter' || disabled || event.repeat) {
        return;
      }

      if (event.nativeEvent.isComposing) {
        return;
      }

      const el = event.target;
      if (!(el instanceof Element)) {
        return;
      }

      const strip = el.closest('[data-tag-combobox-tag]');
      if (!strip) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const raw = strip.getAttribute('data-tag-id');
      if (raw == null) {
        return;
      }

      c.remove(raw);
    },
    [disabled, c.remove]
  );

  const handleComboboxInputBlur = useCallback(() => {
    if (disabled) {
      return;
    }

    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active instanceof Node) {
        if (c.containerRef.current?.contains(active)) {
          return;
        }
        if (popoverPanelRef.current?.contains(active)) {
          return;
        }
      }
      handleOpenChange(false);
    });
  }, [disabled, c.containerRef, handleOpenChange]);

  const handleSearchKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        if (c.isOpen && c.filteredItems.length > 0) {
          event.preventDefault();
          event.stopPropagation();
          if (event.repeat) {
            return;
          }

          const len = c.filteredItems.length;
          const raw = highlightedIndexRef.current;
          const idx = Math.max(0, Math.min(raw, len - 1));
          const item = c.filteredItems[idx];
          if (item) {
            c.toggle(c.getItemId(item));
          }

          return;
        }
      }

      if (event.key === 'ArrowDown') {
        if (c.isOpen && c.filteredItems.length > 0) {
          event.preventDefault();
          onArrowDown();
        }

        return;
      }

      if (event.key === 'ArrowUp') {
        if (c.isOpen && c.filteredItems.length > 0) {
          event.preventDefault();
          onArrowUp();
        }

        return;
      }

      c.handleKeyDown(event);
    },
    [
      c.isOpen,
      c.filteredItems,
      c.handleKeyDown,
      c.getItemId,
      c.toggle,
      highlightedIndexRef,
      onArrowDown,
      onArrowUp
    ]
  );

  return (
    <Popover open={c.isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <div
          ref={c.containerRef}
          role="combobox"
          aria-expanded={c.isOpen}
          className={cn(
            'flex min-h-10 min-w-0 w-full cursor-text flex-wrap items-center gap-1.5 overflow-hidden rounded-lg border border-border-default bg-background-base px-2.5 py-1.5 text-start text-sm',
            'transition-colors duration-150',
            'hover:border-secondary-foreground hover:bg-secondary-hover',
            'focus-within:border-border-dark focus-within:hover:bg-background-base',
            disabled && 'pointer-events-none opacity-50'
          )}
          onClick={c.handleContainerClick}
        >
          <input
            ref={c.inputRef}
            type="text"
            value={c.search}
            onChange={(event) => c.setSearch(event.target.value)}
            onFocus={c.focusInput}
            onBlur={handleComboboxInputBlur}
            onKeyDown={handleSearchKeyDown}
            placeholder={c.selectedItems.length > 0 ? '' : placeholder}
            disabled={disabled}
            className="order-2 min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
          />
          <div
            className="order-1 flex min-w-0 flex-wrap items-center gap-1.5"
            onFocusCapture={handleTagStripFocusCapture}
            onKeyDownCapture={handleTagStripKeyDownCapture}
          >
            {c.selectedItems.map((item) => {
              const id = c.getItemId(item);

              return (
                <span
                  key={id}
                  data-tag-combobox-tag=""
                  data-tag-id={String(id)}
                  className="inline-flex max-w-full min-w-0"
                >
                  {renderTag(item, {
                    onRemove: () => c.remove(id)
                  })}
                </span>
              );
            })}
          </div>
        </div>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) sm:w-(--radix-popover-trigger-width) max-w-none flex-col overflow-hidden p-0"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onFocusOutside={(event) => event.preventDefault()}
      >
        <div
          ref={popoverPanelRef}
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
        >
          <div className="flex shrink-0 items-center gap-2 border-b border-border-default px-3 py-2.5 sm:hidden">
            <MagnifyingGlassIcon
              className="size-4 shrink-0 text-text-tertiary"
              weight="regular"
            />
            <input
              type="text"
              value={c.search}
              onChange={(event) => c.setSearch(event.target.value)}
              onBlur={handleComboboxInputBlur}
              onKeyDown={handleSearchKeyDown}
              placeholder={placeholder}
              className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
              autoFocus={canAutoFocus()}
            />
          </div>
          <TagComboboxHighlightContext.Provider value={highlightContextValue}>
            <div
              ref={handleListContainerRef}
              onWheel={(event) => event.stopPropagation()}
              className="scrollbar-gutter-stable relative isolate max-h-56 min-h-0 flex-1 scroll-py-2 overflow-y-auto overflow-x-hidden overscroll-contain px-2 py-2"
            >
              {c.filteredItems.length === 0 ? (
                <p className="py-4 text-center text-sm text-text-secondary">
                  {comboboxOptions.items.length === 0
                    ? emptyLabel
                    : noMatchLabel}
                </p>
              ) : (
                <>
                  <FloatingListSlabLayer
                    motionKey="tag-combobox-highlight"
                    roundedClassName="rounded-sm"
                    show
                    slab={slabHighlight}
                  />
                  {c.filteredItems.map((item, index) => {
                    const id = c.getItemId(item);
                    const isSelected = c.selectedIds.includes(id);

                    return (
                      <TagComboboxOptionSurface
                        key={id}
                        itemKey={id}
                        onRequestHighlight={() => {
                          requestHighlightForRow(index);
                        }}
                      >
                        {(isUnderSlab) =>
                          renderOptionRow(item, {
                            selected: isSelected,
                            onSelect: () => c.toggle(id),
                            isUnderSlab
                          })
                        }
                      </TagComboboxOptionSurface>
                    );
                  })}
                </>
              )}
            </div>
          </TagComboboxHighlightContext.Provider>
        </div>
      </PopoverContent>
    </Popover>
  );
}
