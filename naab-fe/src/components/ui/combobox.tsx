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
import { useFloatingListHighlight } from '@/hooks/common/floating-list-highlight';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { assignRef } from '@/utils/common/assign-ref';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';

const Slot = SlotPrimitive.Root;

type ComboboxMode = 'popover' | 'inline';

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

  search?: {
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
  };
  filterItems?: boolean;
  isLoading?: boolean;
  loadingLabel?: React.ReactNode;
  emptyLabel?: React.ReactNode;
  noResultsLabel?: React.ReactNode;

  align?: React.ComponentProps<typeof PopoverContent>['align'];
  sideOffset?: React.ComponentProps<typeof PopoverContent>['sideOffset'];
  collisionPadding?: React.ComponentProps<
    typeof PopoverContent
  >['collisionPadding'];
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

function stopPropagationIf(
  event: { stopPropagation: () => void },
  enabled: boolean
) {
  if (enabled) {
    event.stopPropagation();
  }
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
  const open = isControlled ? props.open : internalOpen;

  const setOpen = React.useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setInternalOpen(nextOpen);
      }
      props.onOpenChange?.(nextOpen);
    },
    [isControlled, props.onOpenChange]
  );

  return [open ?? false, setOpen] as const;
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

function renderDefaultComboboxTrigger<T>(
  context: ComboboxRenderTriggerContext<T>
): React.ReactElement {
  return (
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
}

function Combobox<T>(props: ComboboxProps<T>) {
  const mode = props.mode ?? 'popover';
  const disabled = props.disabled ?? false;
  const filterItems = props.filterItems ?? true;
  const isLoading = props.isLoading ?? false;
  const emptyLabel = props.emptyLabel ?? null;
  const noResultsLabel = props.noResultsLabel ?? emptyLabel;
  const align = props.align ?? 'start';
  const sideOffset = props.sideOffset ?? 6;
  const collisionPadding = props.collisionPadding ?? 16;
  const matchTriggerWidth = props.matchTriggerWidth ?? true;
  const motionKey = props.motionKey ?? 'combobox-highlight';
  const showHighlightSlab = props.showHighlightSlab ?? true;
  const stopPropagation = props.stopPropagation ?? false;
  const getItemLabel = props.getItemLabel ?? getDefaultItemLabel;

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
  const searchValue = props.search?.value ?? '';
  const isSearchActive = searchValue.trim().length > 0;

  const selectedValueSet = React.useMemo(
    () => normalizeSelectedValues(props.value, props.selectedValues),
    [props.value, props.selectedValues]
  );

  const itemEntries = React.useMemo(
    () =>
      props.items.map((item) => {
        const value = props.getItemValue(item);
        const label = getItemLabel(item);
        const searchableText =
          props.getItemSearchValue?.(item) ?? `${label} ${value}`;

        return {
          item,
          value,
          label,
          disabled: props.getItemDisabled?.(item) ?? false,
          searchableText
        };
      }),
    [
      props.items,
      props.getItemValue,
      props.getItemDisabled,
      props.getItemSearchValue,
      getItemLabel
    ]
  );

  const visibleEntries = React.useMemo(() => {
    if (!props.search || !filterItems || !isSearchActive) {
      return itemEntries;
    }

    const query = searchValue.trim().toLowerCase();

    return itemEntries.filter((entry) =>
      entry.searchableText.toLowerCase().includes(query)
    );
  }, [filterItems, isSearchActive, itemEntries, props.search, searchValue]);

  const selectableEntries = React.useMemo(
    () => visibleEntries.filter((entry) => !entry.disabled),
    [visibleEntries]
  );

  const selectableIndexByValue = React.useMemo(() => {
    const indexByValue = new Map<string, number>();
    selectableEntries.forEach((entry, index) => {
      indexByValue.set(entry.value, index);
    });

    return indexByValue;
  }, [selectableEntries]);

  const selectedItem = React.useMemo(
    () =>
      itemEntries.find((entry) => selectedValueSet.has(entry.value))?.item,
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

  const setOpen = React.useCallback(
    (nextOpen: boolean) => {
      if (mode === 'inline') {
        return;
      }
      setPopoverOpen(nextOpen);
    },
    [mode, setPopoverOpen]
  );

  const handleSelectEntry = React.useCallback(
    (entry: (typeof visibleEntries)[number]) => {
      if (entry.disabled) {
        return;
      }

      props.onValueChange?.(entry.value, entry.item);
      props.onItemSelect?.(entry.item);

      if (props.closeOnSelect ?? !!props.onValueChange) {
        setOpen(false);
      }
    },
    [props.closeOnSelect, props.onItemSelect, props.onValueChange, setOpen]
  );

  const listNavigation = useFloatingListHighlight({
    isOpen: open,
    items: selectableEntries,
    getItemKey: (entry) => entry.value,
    listContainerElement,
    resetKey: searchValue,
    initialIndex: selectedInitialIndex,
    stopPropagationOnSelect: stopPropagation,
    onSelect: handleSelectEntry,
    onClose: () => setOpen(false)
  });

  const handleSearchInputRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      searchInputRef.current = node;
      assignRef(props.search?.inputRef, node);
    },
    [props.search?.inputRef]
  );

  React.useEffect(() => {
    if (!open || !props.search) {
      return;
    }

    const shouldAutoFocus = props.search.autoFocus ?? mode === 'popover';
    if (!resolveAutoFocus(shouldAutoFocus)) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      focusAutoFocusTarget(searchInputRef.current);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [mode, open, props.search]);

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
          setOpen(true);
        }

        return;
      }

      listNavigation.handleKeyDown(event);
    },
    [listNavigation, mode, open, setOpen]
  );

  const triggerContext: ComboboxRenderTriggerContext<T> = {
    open,
    disabled,
    selectedItem,
    selectedLabel,
    placeholder: props.placeholder
  };

  const trigger = (props.renderTrigger ?? renderDefaultComboboxTrigger)(
    triggerContext
  );

  const listFallback = resolveListFallback({
    isLoading,
    visibleCount: visibleEntries.length,
    searchValue,
    isSearchActive,
    loadingLabel: props.loadingLabel,
    emptyLabel,
    noResultsLabel,
    emptyClassName: props.emptyClassName,
    renderLoading: props.renderLoading,
    renderEmpty: props.renderEmpty
  });

  const panelNode = (
    <div
      className={cn(COMBOBOX_PANEL_CLASS_NAME, props.panelClassName)}
      onClick={(event) => stopPropagationIf(event, stopPropagation)}
      onKeyDown={handleKeyDown}
    >
      {props.search ? (
        <div
          className={cn(
            COMBOBOX_SEARCH_CLASS_NAME,
            props.search.containerClassName
          )}
        >
          <MagnifyingGlassIcon
            className="size-4 shrink-0 text-text-tertiary"
            weight="regular"
          />
          <input
            ref={handleSearchInputRef}
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={props.search.value}
            onChange={(event) =>
              props.search?.onValueChange(event.target.value)
            }
            onKeyDown={(event) => {
              if (listNavigation.handleKeyDown(event)) {
                event.stopPropagation();
              }
            }}
            placeholder={props.search.placeholder}
            className={cn(
              COMBOBOX_SEARCH_INPUT_CLASS_NAME,
              props.search.inputClassName
            )}
          />
          {props.search.isLoading ? (
            <LoadingSpinner removePadding className="size-4 shrink-0" />
          ) : props.search.showClearButton && props.search.value ? (
            <button
              type="button"
              aria-label={props.search.clearLabel}
              className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-background-muted hover:text-text-primary"
              onClick={() => {
                props.search?.onValueChange('');
                focusAutoFocusTarget(searchInputRef.current);
              }}
            >
              <XIcon className="size-3.5" weight="bold" />
            </button>
          ) : null}
        </div>
      ) : null}
      <div
        id={listId}
        ref={setListContainerElement}
        role="listbox"
        onWheel={(event) => event.stopPropagation()}
        className={cn(COMBOBOX_LIST_CLASS_NAME, props.listClassName)}
      >
        <FloatingListHighlightLayer
          motionKey={motionKey}
          roundedClassName="rounded-sm"
          show={showHighlightSlab && !touchScreen.hasTouchCapability}
          slab={listNavigation.slabHighlight}
        >
          {isLoading && visibleEntries.length === 0
            ? (props.renderLoading?.() ?? (
                <div className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-text-secondary">
                  <LoadingSpinner removePadding className="size-4" />
                  {props.loadingLabel ? (
                    <span>{props.loadingLabel}</span>
                  ) : null}
                </div>
              ))
            : visibleEntries.length === 0
              ? (props.renderEmpty?.({ search: searchValue, isSearchActive }) ?? (
                  <div
                    className={cn(
                      'px-3 py-5 text-center text-sm text-text-secondary',
                      props.emptyClassName
                    )}
                  >
                    {isSearchActive ? noResultsLabel : emptyLabel}
                  </div>
                ))
              : null}
          {visibleEntries.length > 0
            ? visibleEntries.map((entry) => {
              const selected = selectedValueSet.has(entry.value);
              const selectableIndex =
                selectableIndexByValue.get(entry.value) ?? -1;
              const keyboardHighlighted =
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
                          keyboardHighlighted &&
                          'bg-secondary text-secondary-foreground',
                        selected && 'font-medium text-text-primary',
                        isHighlighted &&
                          'text-secondary-foreground data-[selected=true]:text-secondary-foreground',
                        selected &&
                          isHighlighted &&
                          'text-secondary-foreground',
                        props.itemClassName
                      )}
                      data-selected={selected ? 'true' : undefined}
                      onPointerDown={(event) => {
                        stopPropagationIf(event, stopPropagation);
                        if (!event.defaultPrevented && !entry.disabled) {
                          hapticFromPointerEvent(event);
                        }
                      }}
                      onClick={(event) => {
                        stopPropagationIf(event, stopPropagation);
                        handleSelectEntry(entry);
                      }}
                    >
                      {props.renderOption ? (
                        props.renderOption(entry.item, {
                          selected,
                          highlighted: isHighlighted || keyboardHighlighted,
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
            })
            : null}
        </FloatingListHighlightLayer>
      </div>
    </div>
  );

  if (mode === 'inline') {
    return (
      <div className={cn('flex min-h-0 min-w-0 flex-col', props.className)}>
        {panelNode}
      </div>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Slot
          data-slot="combobox-trigger"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listId}
          aria-disabled={disabled}
          data-disabled={disabled ? '' : undefined}
          className={props.triggerClassName}
          onPointerDown={(event) => {
            stopPropagationIf(event, stopPropagation);
            if (disabled) {
              event.preventDefault();

              return;
            }
            if (!event.defaultPrevented) {
              hapticFromPointerEvent(event);
            }
          }}
          onClick={(event) => {
            stopPropagationIf(event, stopPropagation);
            if (disabled) {
              event.preventDefault();
            }
          }}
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
          props.contentClassName
        )}
        onOpenAutoFocus={(event) => {
          if (props.search) {
            event.preventDefault();
          }
        }}
        onClick={(event) => stopPropagationIf(event, stopPropagation)}
      >
        {panelNode}
      </PopoverContent>
    </Popover>
  );
}

export { Combobox };
