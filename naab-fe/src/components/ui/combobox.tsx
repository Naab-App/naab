import * as React from 'react';
import {
  CaretDownIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  XIcon
} from '@phosphor-icons/react';
import { Slot as SlotPrimitive } from 'radix-ui';
import {
  FloatingListHighlightItem,
  FloatingListHighlightLayer
} from '@/components/common/floating-list-highlight';
import { LoadingSpinner } from '@/components/common/loading-spinner';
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
import { hapticFromPointerEvent } from '@/utils/common/haptics';

const Slot = SlotPrimitive.Root;

type ComboboxMode = 'popover' | 'inline';

type ComboboxContentProps = React.ComponentProps<typeof PopoverContent>;

interface ComboboxSearchProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  isLoading?: boolean;
  showClearButton?: boolean;
  clearLabel?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  containerClassName?: string;
  inputClassName?: string;
}

interface ComboboxRenderTriggerContext<T> {
  open: boolean;
  disabled: boolean;
  selectedItem: T | undefined;
  selectedLabel: string | undefined;
  placeholder: string | undefined;
}

interface ComboboxRenderOptionContext {
  selected: boolean;
  highlighted: boolean;
  disabled: boolean;
  value: string;
  label: string;
  search: string;
}

interface ComboboxProps<T> {
  items: T[];
  getItemValue: (item: T) => string;
  getItemLabel?: (item: T) => string;
  getItemSearchValue?: (item: T) => string;
  getItemDisabled?: (item: T) => boolean;

  value?: string | null;
  selectedValues?: Iterable<string>;
  onValueChange?: (value: string, item: T) => void;
  onItemSelect?: (item: T) => void;

  mode?: ComboboxMode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  closeOnSelect?: boolean;
  disabled?: boolean;
  placeholder?: string;

  search?: ComboboxSearchProps;
  filterItems?: boolean;
  isLoading?: boolean;
  loadingLabel?: React.ReactNode;
  emptyLabel?: React.ReactNode;
  noResultsLabel?: React.ReactNode;

  align?: ComboboxContentProps['align'];
  sideOffset?: ComboboxContentProps['sideOffset'];
  collisionPadding?: ComboboxContentProps['collisionPadding'];
  matchTriggerWidth?: boolean;

  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  panelClassName?: string;
  listClassName?: string;
  itemClassName?: string;
  emptyClassName?: string;

  motionKey?: string;
  showHighlightSlab?: boolean;
  stopPropagation?: boolean;
  triggerAriaLabel?: string;

  renderTrigger?: (
    context: ComboboxRenderTriggerContext<T>
  ) => React.ReactElement;
  renderOption?: (
    item: T,
    context: ComboboxRenderOptionContext
  ) => React.ReactNode;
  renderEmpty?: (context: {
    search: string;
    isSearchActive: boolean;
  }) => React.ReactNode;
  renderLoading?: () => React.ReactNode;
}

const COMBOBOX_TRIGGER_CLASS_NAME =
  'flex h-10 w-full min-w-0 cursor-pointer items-center justify-between gap-2 overflow-hidden rounded-lg border border-border-default bg-background-base ps-3 pe-2 text-sm outline-none transition-all duration-200 focus-visible:ring-0.4 disabled:pointer-events-none disabled:opacity-50';

const COMBOBOX_PANEL_CLASS_NAME =
  'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden';

const COMBOBOX_CONTENT_CLASS_NAME =
  'flex max-h-(--radix-popover-content-available-height) flex-col overflow-hidden p-0';

const COMBOBOX_SEARCH_CLASS_NAME =
  'flex shrink-0 items-center gap-2 border-b border-border-default px-3 py-2.5';

const COMBOBOX_SEARCH_INPUT_CLASS_NAME =
  'min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary';

const COMBOBOX_LIST_CLASS_NAME =
  'relative isolate max-h-64 min-h-0 flex-1 scroll-py-2 overflow-x-hidden overflow-y-auto overscroll-contain p-1.5';

const COMBOBOX_ITEM_CLASS_NAME =
  'relative z-10 flex min-h-9 w-full min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-sm bg-transparent px-2.5 py-2 text-start text-sm text-text-secondary outline-hidden select-none transition-[color] duration-200 disabled:pointer-events-none disabled:opacity-50 [&_div]:text-inherit [&_p]:text-inherit [&_span]:text-inherit [&_svg]:text-inherit';

function getDefaultItemLabel<T>(item: T): string {
  if (typeof item === 'string' || typeof item === 'number') {
    return String(item);
  }

  if (item && typeof item === 'object') {
    if ('label' in item && typeof item.label === 'string') {
      return item.label;
    }
    if ('name' in item && typeof item.name === 'string') {
      return item.name;
    }
  }

  return '';
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (!ref) {
    return;
  }

  if (typeof ref === 'function') {
    ref(value);

    return;
  }

  ref.current = value;
}

function useControllableOpen(props: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = React.useState(
    props.defaultOpen ?? false
  );
  const isControlled = props.open !== undefined;
  const open = (isControlled ? props.open : internalOpen) ?? false;

  const setOpen = React.useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setInternalOpen(nextOpen);
      }
      props.onOpenChange?.(nextOpen);
    },
    [isControlled, props]
  );

  return [open, setOpen] as const;
}

function normalizeSelectedValues(
  value: string | null | undefined,
  selectedValues: Iterable<string> | undefined
) {
  if (selectedValues) {
    return new Set(Array.from(selectedValues, String));
  }

  if (value == null || value === '') {
    return new Set<string>();
  }

  return new Set([String(value)]);
}

function Combobox<T>(props: ComboboxProps<T>) {
  const {
    items,
    getItemValue,
    getItemLabel = getDefaultItemLabel,
    getItemSearchValue,
    getItemDisabled,
    value,
    selectedValues,
    onValueChange,
    onItemSelect,
    mode = 'popover',
    closeOnSelect,
    disabled = false,
    placeholder,
    search,
    filterItems = true,
    isLoading = false,
    loadingLabel,
    emptyLabel = null,
    noResultsLabel = emptyLabel,
    align = 'start',
    sideOffset = 6,
    collisionPadding = 16,
    matchTriggerWidth = true,
    className,
    triggerClassName,
    contentClassName,
    panelClassName,
    listClassName,
    itemClassName,
    emptyClassName,
    motionKey = 'combobox-highlight',
    showHighlightSlab = true,
    stopPropagation = false,
    triggerAriaLabel,
    renderTrigger,
    renderOption,
    renderEmpty,
    renderLoading
  } = props;

  const touchScreen = useTouchScreen();
  const listId = React.useId();
  const [popoverOpen, setPopoverOpen] = useControllableOpen({
    open: props.open,
    defaultOpen: props.defaultOpen,
    onOpenChange: props.onOpenChange
  });
  const open = mode === 'inline' ? true : popoverOpen;
  const [listContainerElement, setListContainerElement] =
    React.useState<HTMLDivElement | null>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const selectedValueSet = React.useMemo(
    () => normalizeSelectedValues(value, selectedValues),
    [value, selectedValues]
  );
  const searchValue = search?.value ?? '';
  const isSearchActive = searchValue.trim().length > 0;

  const itemEntries = React.useMemo(
    () =>
      items.map((item) => {
        const itemValue = getItemValue(item);
        const label = getItemLabel(item);
        const disabledValue = getItemDisabled?.(item) ?? false;
        const searchableText =
          getItemSearchValue?.(item) ?? `${label} ${itemValue}`;

        return {
          item,
          value: itemValue,
          label,
          disabled: disabledValue,
          searchableText
        };
      }),
    [items, getItemValue, getItemLabel, getItemDisabled, getItemSearchValue]
  );

  const visibleEntries = React.useMemo(() => {
    if (!search || !filterItems || !isSearchActive) {
      return itemEntries;
    }

    const query = searchValue.trim().toLowerCase();

    return itemEntries.filter((entry) =>
      entry.searchableText.toLowerCase().includes(query)
    );
  }, [filterItems, isSearchActive, itemEntries, search, searchValue]);

  const selectableEntries = React.useMemo(
    () => visibleEntries.filter((entry) => !entry.disabled),
    [visibleEntries]
  );

  const selectedItem = React.useMemo(
    () =>
      itemEntries.find((entry) => selectedValueSet.has(entry.value))?.item ??
      undefined,
    [itemEntries, selectedValueSet]
  );
  const selectedLabel = selectedItem ? getItemLabel(selectedItem) : undefined;
  const selectedInitialIndex = React.useMemo(() => {
    if (selectableEntries.length === 0) {
      return -1;
    }
    if (isSearchActive) {
      return 0;
    }

    const index = selectableEntries.findIndex((entry) =>
      selectedValueSet.has(entry.value)
    );

    return index >= 0 ? index : 0;
  }, [isSearchActive, selectableEntries, selectedValueSet]);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (mode === 'inline') {
        return;
      }
      setPopoverOpen(nextOpen);
    },
    [mode, setPopoverOpen]
  );

  const handleClose = React.useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  const handleSelectEntry = React.useCallback(
    (entry: (typeof itemEntries)[number]) => {
      if (entry.disabled) {
        return;
      }

      onValueChange?.(entry.value, entry.item);
      onItemSelect?.(entry.item);

      const shouldClose = closeOnSelect ?? !!onValueChange;
      if (shouldClose) {
        handleOpenChange(false);
      }
    },
    [closeOnSelect, handleOpenChange, onItemSelect, onValueChange]
  );

  const listNavigation = useDropdownListNavigation({
    isOpen: open,
    items: selectableEntries,
    getItemKey: (entry) => entry.value,
    listContainerElement,
    resetKey: searchValue,
    initialIndex: selectedInitialIndex,
    stopPropagationOnSelect: stopPropagation,
    onSelect: handleSelectEntry,
    onClose: handleClose
  });

  const handleSearchInputRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      searchInputRef.current = node;
      assignRef(search?.inputRef, node);
    },
    [search?.inputRef]
  );

  React.useEffect(() => {
    if (!open || !search) {
      return;
    }

    const shouldAutoFocus = search.autoFocus ?? mode === 'popover';
    if (!resolveAutoFocus(shouldAutoFocus)) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      focusAutoFocusTarget(searchInputRef.current);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [mode, open, search]);

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent) => {
      if (!open && mode === 'popover') {
        if (
          event.key === 'Enter' ||
          event.key === ' ' ||
          event.key === 'ArrowDown' ||
          event.key === 'ArrowUp'
        ) {
          event.preventDefault();
          handleOpenChange(true);
        }

        return;
      }

      listNavigation.handleKeyDown(event);
    },
    [handleOpenChange, listNavigation, mode, open]
  );

  const handleSearchKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (listNavigation.handleKeyDown(event)) {
        event.stopPropagation();
      }
    },
    [listNavigation]
  );

  const handleTriggerPointerDown = React.useCallback(
    (event: React.PointerEvent) => {
      if (stopPropagation) {
        event.stopPropagation();
      }
      if (disabled) {
        event.preventDefault();

        return;
      }
      if (!event.defaultPrevented) {
        hapticFromPointerEvent(event);
      }
    },
    [disabled, stopPropagation]
  );

  const handleTriggerClick = React.useCallback(
    (event: React.MouseEvent) => {
      if (stopPropagation) {
        event.stopPropagation();
      }
      if (disabled) {
        event.preventDefault();
      }
    },
    [disabled, stopPropagation]
  );

  const handleContentClick = React.useCallback(
    (event: React.MouseEvent) => {
      if (stopPropagation) {
        event.stopPropagation();
      }
    },
    [stopPropagation]
  );

  const renderDefaultTrigger = (
    context: ComboboxRenderTriggerContext<T>
  ): React.ReactElement => (
    <button
      type="button"
      disabled={context.disabled}
      className={COMBOBOX_TRIGGER_CLASS_NAME}
    >
      <TruncateText className="min-w-0 flex-1 text-start">
        {context.selectedLabel ?? context.placeholder ?? ''}
      </TruncateText>
      <CaretDownIcon
        className={cn(
          'size-4 shrink-0 text-text-tertiary transition-transform',
          context.open && 'rotate-180'
        )}
        weight="bold"
      />
    </button>
  );

  const triggerContext: ComboboxRenderTriggerContext<T> = {
    open,
    disabled,
    selectedItem,
    selectedLabel,
    placeholder
  };

  const trigger = (renderTrigger ?? renderDefaultTrigger)(triggerContext);

  const searchNode = search ? (
    <div className={cn(COMBOBOX_SEARCH_CLASS_NAME, search.containerClassName)}>
      <MagnifyingGlassIcon
        className="size-4 shrink-0 text-text-tertiary"
        weight="regular"
      />
      <input
        ref={handleSearchInputRef}
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={search.value}
        onChange={(event) => search.onValueChange(event.target.value)}
        onKeyDown={handleSearchKeyDown}
        placeholder={search.placeholder}
        className={cn(COMBOBOX_SEARCH_INPUT_CLASS_NAME, search.inputClassName)}
      />
      {search.isLoading ? (
        <LoadingSpinner removePadding className="size-4 shrink-0" />
      ) : search.showClearButton && search.value ? (
        <button
          type="button"
          aria-label={search.clearLabel}
          className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-background-muted hover:text-text-primary"
          onClick={() => {
            search.onValueChange('');
            focusAutoFocusTarget(searchInputRef.current);
          }}
        >
          <XIcon className="size-3.5" weight="bold" />
        </button>
      ) : null}
    </div>
  ) : null;

  const emptyNode = (() => {
    if (isLoading && visibleEntries.length === 0) {
      if (renderLoading) {
        return renderLoading();
      }

      return (
        <div className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-text-secondary">
          <LoadingSpinner removePadding className="size-4" />
          {loadingLabel ? <span>{loadingLabel}</span> : null}
        </div>
      );
    }

    if (visibleEntries.length > 0) {
      return null;
    }

    if (renderEmpty) {
      return renderEmpty({ search: searchValue, isSearchActive });
    }

    return (
      <div
        className={cn(
          'px-3 py-5 text-center text-sm text-text-secondary',
          emptyClassName
        )}
      >
        {isSearchActive ? noResultsLabel : emptyLabel}
      </div>
    );
  })();

  const listNode = (
    <div
      id={listId}
      ref={setListContainerElement}
      role="listbox"
      onWheel={(event) => event.stopPropagation()}
      className={cn(COMBOBOX_LIST_CLASS_NAME, listClassName)}
    >
      <FloatingListHighlightLayer
        motionKey={motionKey}
        roundedClassName="rounded-sm"
        show={showHighlightSlab && !touchScreen.hasTouchCapability}
        slab={listNavigation.slabHighlight}
      >
        {emptyNode ??
          visibleEntries.map((entry) => {
            const selected = selectedValueSet.has(entry.value);
            const selectableIndex = selectableEntries.findIndex(
              (selectableEntry) => selectableEntry.value === entry.value
            );
            const highlighted =
              selectableIndex >= 0 &&
              listNavigation.highlightedIndex === selectableIndex;

            return (
              <FloatingListHighlightItem
                key={entry.value}
                itemKey={entry.value}
                onRequestHighlight={() => {
                  if (selectableIndex >= 0) {
                    listNavigation.requestHighlightForIndex(selectableIndex);
                  }
                }}
              >
                {({ isHighlighted }) => (
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={entry.disabled}
                    className={cn(
                      COMBOBOX_ITEM_CLASS_NAME,
                      touchScreen.hasTouchCapability &&
                        highlighted &&
                        'bg-secondary text-secondary-foreground',
                      selected && 'font-medium text-text-primary',
                      isHighlighted &&
                        'text-secondary-foreground data-[selected=true]:text-secondary-foreground',
                      selected && isHighlighted && 'text-secondary-foreground',
                      itemClassName
                    )}
                    data-selected={selected ? 'true' : undefined}
                    onPointerDown={(event) => {
                      if (stopPropagation) {
                        event.stopPropagation();
                      }
                      if (!event.defaultPrevented && !entry.disabled) {
                        hapticFromPointerEvent(event);
                      }
                    }}
                    onClick={(event) => {
                      if (stopPropagation) {
                        event.stopPropagation();
                      }
                      handleSelectEntry(entry);
                    }}
                  >
                    {renderOption ? (
                      renderOption(entry.item, {
                        selected,
                        highlighted: isHighlighted || highlighted,
                        disabled: entry.disabled,
                        value: entry.value,
                        label: entry.label,
                        search: searchValue
                      })
                    ) : (
                      <>
                        <TruncateText className="min-w-0 flex-1 text-start text-inherit">
                          {entry.label}
                        </TruncateText>
                        {selected ? (
                          <CheckIcon
                            className="size-4 shrink-0 text-current"
                            weight="bold"
                          />
                        ) : null}
                      </>
                    )}
                  </button>
                )}
              </FloatingListHighlightItem>
            );
          })}
      </FloatingListHighlightLayer>
    </div>
  );

  const panelNode = (
    <div
      className={cn(COMBOBOX_PANEL_CLASS_NAME, panelClassName)}
      onClick={handleContentClick}
      onKeyDown={handleKeyDown}
    >
      {searchNode}
      {listNode}
    </div>
  );

  if (mode === 'inline') {
    return (
      <div className={cn('flex min-h-0 min-w-0 flex-col', className)}>
        {panelNode}
      </div>
    );
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Slot
          data-slot="combobox-trigger"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listId}
          aria-label={triggerAriaLabel}
          aria-disabled={disabled}
          data-disabled={disabled ? '' : undefined}
          className={triggerClassName}
          onPointerDown={handleTriggerPointerDown}
          onClick={handleTriggerClick}
          onKeyDown={handleKeyDown}
        >
          {trigger}
        </Slot>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          COMBOBOX_CONTENT_CLASS_NAME,
          matchTriggerWidth &&
            'w-(--radix-popover-trigger-width) max-w-(--radix-popover-trigger-width) min-w-0',
          contentClassName
        )}
        onOpenAutoFocus={(event) => {
          if (search) {
            event.preventDefault();
          }
        }}
        onClick={handleContentClick}
      >
        {panelNode}
      </PopoverContent>
    </Popover>
  );
}

export { Combobox };
export type {
  ComboboxProps,
  ComboboxRenderOptionContext,
  ComboboxRenderTriggerContext,
  ComboboxSearchProps
};
