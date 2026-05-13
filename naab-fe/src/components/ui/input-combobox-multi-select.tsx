import {
  type Dispatch,
  type FocusEvent,
  type KeyboardEvent,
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
import { useDropdownListNavigation } from '@/hooks/common/dropdown-list-navigation';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

interface InputComboboxMultiSelectRenderTagContext {
  onRemove: () => void;
}

interface InputComboboxMultiSelectRenderOptionContext {
  selected: boolean;
  onSelect: () => void;
  isUnderSlab: boolean;
}

interface InputComboboxMultiSelectPropsHook<T> {
  items: T[];
  selectedIds: string[];
  onSelectedIdsChange: Dispatch<SetStateAction<string[]>>;
  getItemId: (item: T) => string;
  getSearchableText?: (item: T) => string;
}

interface InputComboboxMultiSelectProps<
  T
> extends InputComboboxMultiSelectPropsHook<T> {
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

function getInputComboboxMultiSelectDefaultSearchableText<T>(item: T): string {
  if (item && typeof item === 'object' && 'name' in item) {
    const name = item.name;
    if (typeof name === 'string') return name;
  }

  return '';
}

function useInputComboboxMultiSelect<T>(
  props: InputComboboxMultiSelectPropsHook<T>
) {
  const {
    items,
    selectedIds,
    onSelectedIdsChange,
    getItemId,
    getSearchableText: getSearchableTextProp
  } = props;

  const getSearchableText =
    getSearchableTextProp ?? getInputComboboxMultiSelectDefaultSearchableText;

  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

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

  const toggle = useCallback(
    (id: string) => {
      onSelectedIdsChange((previous: string[]) =>
        previous.includes(id)
          ? previous.filter((x) => x !== id)
          : [...previous, id]
      );
      setSearch('');
      requestAnimationFrame(() => focusAutoFocusTarget(inputRef.current));
    },
    [onSelectedIdsChange]
  );

  const remove = useCallback(
    (id: string) => {
      onSelectedIdsChange((previous: string[]) =>
        previous.filter((x) => x !== id)
      );
      requestAnimationFrame(() => focusAutoFocusTarget(inputRef.current));
    },
    [onSelectedIdsChange]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setSearch('');
        inputRef.current?.blur();
      }
      if (
        event.key === 'Backspace' &&
        search === '' &&
        selectedItems.length > 0
      ) {
        const lastSelected = selectedItems[selectedItems.length - 1];
        if (lastSelected) remove(getItemId(lastSelected));
      }
    },
    [search, selectedItems, remove, getItemId]
  );

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) setSearch('');
  }, []);

  const handleContainerClick = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      inputRef.current?.focus();
    },
    [isOpen]
  );

  const focusInput = useCallback(() => {
    setIsOpen(true);
  }, []);

  return {
    search,
    setSearch,
    isOpen,
    inputRef,
    containerRef,
    selectedItems,
    filteredItems,
    selectedIds,
    toggle,
    remove,
    handleKeyDown,
    handleOpenChange,
    handleContainerClick,
    focusInput,
    getItemId
  };
}

function InputComboboxMultiSelect<T>(props: InputComboboxMultiSelectProps<T>) {
  const {
    placeholder,
    emptyLabel,
    noMatchLabel,
    disabled,
    renderTag,
    renderOption,
    ...comboboxOptions
  } = props;

  const touchScreen = useTouchScreen();
  const shouldAutoFocusSearch = resolveAutoFocus(true);
  const c = useInputComboboxMultiSelect(comboboxOptions);
  const [listContainerElement, setListContainerElement] =
    useState<HTMLDivElement | null>(null);
  const popoverPanelRef = useRef<HTMLDivElement | null>(null);

  const handleListContainerRef = useCallback((node: HTMLDivElement | null) => {
    setListContainerElement(node);
  }, []);

  const handleOptionSelect = useCallback(
    (item: T) => {
      c.toggle(c.getItemId(item));
    },
    [c]
  );

  const handleNavigationClose = useCallback(() => {
    c.handleOpenChange(false);
    c.inputRef.current?.blur();
  }, [c]);

  const listNavigation = useDropdownListNavigation<T>({
    isOpen: c.isOpen,
    resetKey: c.search,
    items: c.filteredItems,
    getItemKey: c.getItemId,
    listContainerElement,
    stopPropagationOnSelect: true,
    onSelect: handleOptionSelect,
    onClose: handleNavigationClose
  });

  const getOptionLabel = (item: T) =>
    comboboxOptions.getSearchableText
      ? comboboxOptions.getSearchableText(item)
      : getInputComboboxMultiSelectDefaultSearchableText(item);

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
    [c]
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

      if (next.closest('[data-input-combobox-multi-select-tag]')) {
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

      const strip = el.closest('[data-input-combobox-multi-select-tag]');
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
    [disabled, c]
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
      if (listNavigation.handleKeyDown(event)) {
        return;
      }

      c.handleKeyDown(event);
    },
    [c, listNavigation]
  );

  return (
    <Popover open={c.isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <div
          ref={c.containerRef}
          role="combobox"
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
                  data-input-combobox-multi-select-tag=""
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
              autoFocus={shouldAutoFocusSearch}
            />
          </div>
          <div
            ref={handleListContainerRef}
            onWheel={(event) => event.stopPropagation()}
            className="relative isolate max-h-56 min-h-0 flex-1 scroll-py-2 overflow-y-auto overflow-x-hidden overscroll-contain px-2 py-2"
          >
            <FloatingListHighlightLayer
              motionKey="input-combobox-multi-select-highlight"
              slab={listNavigation.slabHighlight}
              show={!touchScreen.hasTouchCapability}
            >
              {c.filteredItems.length === 0 ? (
                <p className="py-4 text-center text-sm text-text-secondary">
                  {comboboxOptions.items.length === 0
                    ? emptyLabel
                    : noMatchLabel}
                </p>
              ) : (
                <>
                  {c.filteredItems.map((item, index) => {
                    const id = c.getItemId(item);
                    const isSelected = c.selectedIds.includes(id);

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
                            onSelect: () => c.toggle(id),
                            isUnderSlab: isHighlighted
                          })
                        }
                      </FloatingListHighlightItem>
                    );
                  })}
                </>
              )}
            </FloatingListHighlightLayer>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export {
  InputComboboxMultiSelect,
  getInputComboboxMultiSelectDefaultSearchableText,
  useInputComboboxMultiSelect
};
export type {
  InputComboboxMultiSelectProps,
  InputComboboxMultiSelectPropsHook,
  InputComboboxMultiSelectRenderOptionContext,
  InputComboboxMultiSelectRenderTagContext
};
