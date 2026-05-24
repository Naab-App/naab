import {
  type Dispatch,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type SetStateAction,
  useCallback,
  useMemo,
  useRef,
  useState
} from 'react';
import { CheckIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import {
  FloatingListHighlightItem,
  FloatingListHighlightLayer
} from '@/components/common/floating-list-highlight';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useFloatingListHighlight } from '@/hooks/common/floating-list-highlight';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

const TAG_SELECTOR = '[data-input-combobox-multi-select-tag]';

export interface InputComboboxMultiSelectRenderTagContext {
  onRemove: () => void;
}

export interface InputComboboxMultiSelectRenderOptionContext {
  selected: boolean;
  onSelect: () => void;
  isUnderSlab: boolean;
}

export interface InputComboboxMultiSelectProps<T> {
  items: T[];
  selectedIds: string[];
  onSelectedIdsChange: Dispatch<SetStateAction<string[]>>;
  getItemId: (item: T) => string;
  getSearchableText?: (item: T) => string;
  placeholder: string;
  emptyLabel: string;
  noMatchLabel: string;
  disabled?: boolean;
  renderTag: (
    item: T,
    context: InputComboboxMultiSelectRenderTagContext
  ) => ReactNode;
  renderOption?: (
    item: T,
    context: InputComboboxMultiSelectRenderOptionContext
  ) => ReactNode;
}

function getDefaultSearchableText<T>(item: T): string {
  if (item && typeof item === 'object' && 'name' in item) {
    const name = item.name;
    if (typeof name === 'string') return name;
  }

  return '';
}

function InputComboboxMultiSelect<T>(props: InputComboboxMultiSelectProps<T>) {
  const {
    placeholder,
    emptyLabel,
    noMatchLabel,
    disabled,
    renderTag,
    renderOption,
    items,
    selectedIds,
    onSelectedIdsChange,
    getItemId,
    getSearchableText: getSearchableTextProp
  } = props;

  const getSearchableText = getSearchableTextProp ?? getDefaultSearchableText;
  const touchScreen = useTouchScreen();
  const shouldAutoFocusSearch = resolveAutoFocus(true);

  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverPanelRef = useRef<HTMLDivElement | null>(null);
  const [listContainerElement, setListContainerElement] =
    useState<HTMLDivElement | null>(null);

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.includes(getItemId(item))),
    [items, selectedIds, getItemId]
  );

  const filteredItems = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return items;

    return items.filter((item) =>
      getSearchableText(item).toLowerCase().includes(query)
    );
  }, [items, search, getSearchableText]);

  const focusSearchInput = useCallback(() => {
    requestAnimationFrame(() => focusAutoFocusTarget(inputRef.current));
  }, []);

  const toggle = useCallback(
    (id: string) => {
      onSelectedIdsChange((previous) =>
        previous.includes(id)
          ? previous.filter((x) => x !== id)
          : [...previous, id]
      );
      setSearch('');
      focusSearchInput();
    },
    [onSelectedIdsChange, focusSearchInput]
  );

  const remove = useCallback(
    (id: string) => {
      onSelectedIdsChange((previous) => previous.filter((x) => x !== id));
      focusSearchInput();
    },
    [onSelectedIdsChange, focusSearchInput]
  );

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) setSearch('');
  }, []);

  const closeCombobox = useCallback(() => {
    handleOpenChange(false);
    inputRef.current?.blur();
  }, [handleOpenChange]);

  const handleContainerClick = useCallback((event: MouseEvent) => {
    event.preventDefault();
    setIsOpen(true);
    inputRef.current?.focus();
  }, []);

  const handleInputKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeCombobox();
        return;
      }

      if (
        event.key === 'Backspace' &&
        search === '' &&
        selectedItems.length > 0
      ) {
        remove(getItemId(selectedItems[selectedItems.length - 1]!));
      }
    },
    [closeCombobox, search, selectedItems, remove, getItemId]
  );

  const listNavigation = useFloatingListHighlight<T>({
    isOpen,
    resetKey: search,
    items: filteredItems,
    getItemKey: getItemId,
    listContainerElement,
    stopPropagationOnSelect: true,
    onSelect: (item) => toggle(getItemId(item)),
    onClose: closeCombobox
  });

  const handleSearchKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (!listNavigation.handleKeyDown(event)) {
        handleInputKeyDown(event);
      }
    },
    [listNavigation, handleInputKeyDown]
  );

  const handleComboboxInputBlur = useCallback(() => {
    if (disabled) return;

    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (
        active instanceof Node &&
        (containerRef.current?.contains(active) ||
          popoverPanelRef.current?.contains(active))
      ) {
        return;
      }
      handleOpenChange(false);
    });
  }, [disabled, handleOpenChange]);

  const handleTagStripFocusCapture = useCallback(
    (event: FocusEvent<HTMLDivElement>) => {
      if (disabled || !isOpen) return;

      const target = event.target;
      if (target instanceof Element && target.closest(TAG_SELECTOR)) {
        handleOpenChange(false);
      }
    },
    [disabled, isOpen, handleOpenChange]
  );

  const handleTagStripKeyDownCapture = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (
        event.key !== 'Enter' ||
        disabled ||
        event.repeat ||
        event.nativeEvent.isComposing
      ) {
        return;
      }

      const el = event.target;
      if (!(el instanceof Element)) return;

      const strip = el.closest(TAG_SELECTOR);
      if (!strip) return;

      event.preventDefault();
      event.stopPropagation();

      const id = strip.getAttribute('data-tag-id');
      if (id != null) remove(id);
    },
    [disabled, remove]
  );

  const emptyMessage = items.length === 0 ? emptyLabel : noMatchLabel;

  const defaultRenderOption = (
    item: T,
    ctx: InputComboboxMultiSelectRenderOptionContext
  ) => (
    <button
      type="button"
      onClick={ctx.onSelect}
      className={cn(
        'flex min-w-0 w-full cursor-pointer items-center gap-2 rounded-sm bg-transparent px-2 py-2.5 text-sm outline-hidden select-none transition-[color] duration-200 overflow-hidden',
        'text-text-secondary [&_span]:text-inherit',
        ctx.isUnderSlab
          ? 'text-secondary-foreground'
          : ctx.selected && 'text-text-primary'
      )}
    >
      <TruncateText as="span" className="min-w-0 flex-1 text-start">
        {getSearchableText(item)}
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

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <div
          ref={containerRef}
          role="combobox"
          className={cn(
            'flex min-h-10 min-w-0 w-full cursor-text flex-wrap items-center gap-1.5 overflow-hidden rounded-lg border border-border-default bg-background-base px-2.5 py-1.5 text-start text-sm',
            'transition-colors duration-150',
            'hover:border-secondary-foreground hover:bg-secondary-hover',
            'focus-within:border-border-dark focus-within:hover:bg-background-base',
            disabled && 'pointer-events-none opacity-50'
          )}
          onClick={handleContainerClick}
        >
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onFocus={() => setIsOpen(true)}
            onBlur={handleComboboxInputBlur}
            onKeyDown={handleSearchKeyDown}
            placeholder={selectedItems.length > 0 ? '' : placeholder}
            disabled={disabled}
            className="order-2 min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
          />
          <div
            className="order-1 flex min-w-0 flex-wrap items-center gap-1.5"
            onFocusCapture={handleTagStripFocusCapture}
            onKeyDownCapture={handleTagStripKeyDownCapture}
          >
            {selectedItems.map((item) => {
              const id = getItemId(item);

              return (
                <span
                  key={id}
                  data-input-combobox-multi-select-tag=""
                  data-tag-id={String(id)}
                  className="inline-flex max-w-full min-w-0"
                >
                  {renderTag(item, {
                    onRemove: () => remove(id)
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
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onBlur={handleComboboxInputBlur}
              onKeyDown={handleSearchKeyDown}
              placeholder={placeholder}
              className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
              autoFocus={shouldAutoFocusSearch}
            />
          </div>
          <div
            ref={setListContainerElement}
            onWheel={(event) => event.stopPropagation()}
            className="relative isolate max-h-56 min-h-0 flex-1 scroll-py-2 overflow-y-auto overflow-x-hidden overscroll-contain px-2 py-2"
          >
            <FloatingListHighlightLayer
              motionKey="input-combobox-multi-select-highlight"
              slab={listNavigation.slabHighlight}
              show={!touchScreen.hasTouchCapability}
            >
              {filteredItems.length === 0 ? (
                <p className="py-4 text-center text-sm text-text-secondary">
                  {emptyMessage}
                </p>
              ) : (
                filteredItems.map((item, index) => {
                  const id = getItemId(item);
                  const isSelected = selectedIds.includes(id);

                  return (
                    <FloatingListHighlightItem
                      key={id}
                      itemKey={id}
                      onRequestHighlight={() => {
                        listNavigation.requestHighlightForIndex(index);
                      }}
                    >
                      {({ isHighlighted }) =>
                        renderOptionRow(item, {
                          selected: isSelected,
                          onSelect: () => toggle(id),
                          isUnderSlab: isHighlighted
                        })
                      }
                    </FloatingListHighlightItem>
                  );
                })
              )}
            </FloatingListHighlightLayer>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { InputComboboxMultiSelect };
