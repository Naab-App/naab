import * as React from 'react';
import { Combobox as ComboboxPrimitive } from '@base-ui/react';
import { CaretDownIcon, CheckIcon, XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { cn } from '@/utils/common/cn';

type ComboboxSize = 'sm' | 'default';

type ComboboxInputProps = Omit<ComboboxPrimitive.Input.Props, 'size'> & {
  showTrigger?: boolean;
  size?: ComboboxSize;
};

type ComboboxListProps = Omit<ComboboxPrimitive.List.Props, 'children'> & {
  children?:
    | React.ReactNode
    | ((item: unknown, index: number) => React.ReactNode);
};

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ComboboxHighlightContextValue {
  highlightRect: HighlightRect | null;
  setHighlightRect: (rect: HighlightRect | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const ComboboxHighlightContext =
  React.createContext<ComboboxHighlightContextValue | null>(null);

const ComboboxInternalAnchorContext =
  React.createContext<React.RefObject<HTMLDivElement | null> | null>(null);

function Combobox<Value, Multiple extends boolean | undefined = false>(
  props: ComboboxPrimitive.Root.Props<Value, Multiple>
) {
  const anchorRef = React.useRef<HTMLDivElement | null>(null);

  return (
    <ComboboxInternalAnchorContext.Provider value={anchorRef}>
      <ComboboxPrimitive.Root {...props} />
    </ComboboxInternalAnchorContext.Provider>
  );
}

function useComboboxHighlight() {
  return React.useContext(ComboboxHighlightContext);
}

function useComboboxItemHighlight() {
  const highlightContext = useComboboxHighlight();
  const itemRef = React.useRef<HTMLDivElement>(null);

  const onMouseEnter = React.useCallback(() => {
    if (!highlightContext || !itemRef.current) return;

    const container = highlightContext.containerRef.current;
    if (!container) return;

    const itemRect = itemRef.current.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    highlightContext.setHighlightRect({
      top: itemRect.top - containerRect.top + container.scrollTop,
      left: itemRect.left - containerRect.left + container.scrollLeft,
      width: itemRect.width,
      height: itemRect.height
    });
  }, [highlightContext]);

  return { itemRef, onMouseEnter };
}

function ComboboxValue(props: ComboboxPrimitive.Value.Props) {
  return <ComboboxPrimitive.Value data-slot="combobox-value" {...props} />;
}

function ComboboxTrigger(
  props: React.ComponentProps<'span'> & {
    size?: ComboboxSize;
  }
) {
  const { className, children, size = 'default', ...triggerProps } = props;

  return (
    <span
      data-slot="combobox-trigger"
      data-size={size}
      className={cn(
        'pointer-events-none flex shrink-0 items-center justify-center text-text-tertiary',
        size === 'sm' ? 'size-4' : 'size-5',
        className
      )}
      {...triggerProps}
    >
      {children ?? (
        <CaretDownIcon
          data-slot="combobox-trigger-icon"
          className="size-4 transition-transform duration-200 peer-data-[popup-open]/combobox-input:rotate-180"
          weight="regular"
        />
      )}
    </span>
  );
}

function ComboboxInput(props: ComboboxInputProps) {
  const {
    className,
    children,
    disabled = false,
    showTrigger = true,
    size = 'default',
    ...inputProps
  } = props;

  const anchorRef = React.useContext(ComboboxInternalAnchorContext);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const isInvalid =
    inputProps['aria-invalid'] === true ||
    inputProps['aria-invalid'] === 'true';

  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      inputRef.current?.focus();
    },
    [disabled]
  );

  return (
    <div
      ref={anchorRef}
      data-slot="combobox-input-wrapper"
      data-size={size}
      onClick={handleClick}
      className={cn(
        'group/combobox-input flex cursor-text items-center gap-x-2 overflow-hidden rounded-lg border bg-background-base px-3 text-sm text-text-primary transition-all duration-200',
        size === 'sm' ? 'h-9' : 'h-10',
        isInvalid
          ? 'border-error/90 hover:border-error focus-within:border-error focus-within:ring-error/20'
          : 'border-border-default hover:border-border-dark focus-within:border-border-dark',
        'focus-within:ring-0.4',
        disabled && 'pointer-events-none opacity-50',
        className
      )}
    >
      <ComboboxPrimitive.Input
        ref={inputRef}
        data-slot="combobox-input"
        disabled={disabled}
        className="peer/combobox-input min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
        {...inputProps}
      />
      {showTrigger && <ComboboxTrigger size={size} />}
      {children}
    </div>
  );
}

function ComboboxContent(
  props: ComboboxPrimitive.Popup.Props &
    Pick<
      ComboboxPrimitive.Positioner.Props,
      'side' | 'align' | 'sideOffset' | 'alignOffset' | 'anchor'
    >
) {
  const {
    className,
    children,
    side = 'bottom',
    sideOffset = 6,
    align = 'start',
    alignOffset = 0,
    anchor,
    ...contentProps
  } = props;

  const internalAnchorRef = React.useContext(ComboboxInternalAnchorContext);
  const [highlightRect, setHighlightRect] =
    React.useState<HighlightRect | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const resolvedAnchor = React.useMemo(() => {
    if (anchor !== undefined) {
      return anchor;
    }

    if (!internalAnchorRef) {
      return undefined;
    }

    return () => internalAnchorRef.current;
  }, [anchor, internalAnchorRef]);

  const contextValue = React.useMemo(
    () => ({ highlightRect, setHighlightRect, containerRef }),
    [highlightRect]
  );

  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={resolvedAnchor}
        className="isolate z-50"
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          className={cn(
            'group/combobox-content bg-background-base text-text-primary data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative max-h-96 w-(--anchor-width) min-w-(--anchor-width) max-w-(--available-width) origin-(--transform-origin) overflow-hidden rounded-lg border border-border-default shadow-md duration-100',
            className
          )}
          {...contentProps}
        >
          <ComboboxHighlightContext.Provider value={contextValue}>
            {children}
          </ComboboxHighlightContext.Provider>
        </ComboboxPrimitive.Popup>
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

function ComboboxList(props: ComboboxListProps) {
  const { className, children, onMouseLeave, ...listProps } = props;
  const highlightContext = useComboboxHighlight();
  const { isAbove } = useBreakpoint();
  const renderItems =
    typeof children === 'function'
      ? (children as (item: unknown, index: number) => React.ReactNode)
      : null;
  const staticChildren = typeof children === 'function' ? null : children;

  const handleMouseLeave: ComboboxPrimitive.List.Props['onMouseLeave'] = (
    event
  ) => {
    highlightContext?.setHighlightRect(null);
    onMouseLeave?.(event);
  };

  return (
    <ComboboxPrimitive.List
      ref={highlightContext?.containerRef}
      data-slot="combobox-list"
      className={cn(
        'relative max-h-[min(var(--available-height),24rem)] overflow-y-auto p-1 data-empty:p-0',
        className
      )}
      onMouseLeave={handleMouseLeave}
      {...listProps}
    >
      <AnimatePresence>
        {highlightContext?.highlightRect && isAbove('2xl') && (
          <motion.div
            key="combobox-highlight"
            className="pointer-events-none absolute z-0 rounded-sm bg-secondary"
            initial={false}
            animate={{
              x: highlightContext.highlightRect.left,
              y: highlightContext.highlightRect.top,
              width: highlightContext.highlightRect.width,
              height: highlightContext.highlightRect.height,
              opacity: 1
            }}
            exit={{ opacity: 0 }}
            transition={{
              type: 'spring',
              stiffness: 400,
              damping: 25,
              mass: 1,
              opacity: { duration: 0.15 }
            }}
            style={{
              top: 0,
              left: 0
            }}
          />
        )}
      </AnimatePresence>
      {renderItems ? (
        <ComboboxPrimitive.Collection>
          {renderItems}
        </ComboboxPrimitive.Collection>
      ) : (
        staticChildren
      )}
    </ComboboxPrimitive.List>
  );
}

function ComboboxItem(props: ComboboxPrimitive.Item.Props) {
  const {
    className,
    children,
    onMouseEnter: onMouseEnterProp,
    ...itemProps
  } = props;

  const { itemRef, onMouseEnter } = useComboboxItemHighlight();

  const handleMouseEnter: ComboboxPrimitive.Item.Props['onMouseEnter'] = (
    event
  ) => {
    onMouseEnter();
    onMouseEnterProp?.(event);
  };

  return (
    <ComboboxPrimitive.Item
      ref={itemRef}
      data-slot="combobox-item"
      className={cn(
        "relative z-10 flex w-full cursor-pointer items-center gap-2 rounded-sm py-1.5 ps-2 pe-8 text-sm text-text-primary outline-hidden select-none transition-colors data-[highlighted]:text-text-primary data-[selected]:font-medium data-[selected]:text-primary data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      onMouseEnter={handleMouseEnter}
      {...itemProps}
    >
      {children}
      <ComboboxPrimitive.ItemIndicator
        data-slot="combobox-item-indicator"
        render={
          <span className="pointer-events-none absolute end-2 flex size-4 items-center justify-center" />
        }
      >
        <CheckIcon
          className="pointer-events-none size-4 text-primary"
          weight="bold"
        />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  );
}

function ComboboxGroup(props: ComboboxPrimitive.Group.Props) {
  return <ComboboxPrimitive.Group data-slot="combobox-group" {...props} />;
}

function ComboboxLabel(props: ComboboxPrimitive.GroupLabel.Props) {
  const { className, ...labelProps } = props;

  return (
    <ComboboxPrimitive.GroupLabel
      data-slot="combobox-label"
      className={cn('px-2 py-1.5 text-xs text-text-tertiary', className)}
      {...labelProps}
    />
  );
}

function ComboboxCollection(props: ComboboxPrimitive.Collection.Props) {
  return (
    <ComboboxPrimitive.Collection data-slot="combobox-collection" {...props} />
  );
}

function ComboboxEmpty(props: ComboboxPrimitive.Empty.Props) {
  const { className, ...emptyProps } = props;

  return (
    <ComboboxPrimitive.Empty
      data-slot="combobox-empty"
      className={cn(
        'w-full py-3 text-center text-sm text-text-tertiary empty:hidden',
        className
      )}
      {...emptyProps}
    />
  );
}

function ComboboxSeparator(props: ComboboxPrimitive.Separator.Props) {
  const { className, ...separatorProps } = props;

  return (
    <ComboboxPrimitive.Separator
      data-slot="combobox-separator"
      className={cn('bg-border-default -mx-1 my-1 h-px', className)}
      {...separatorProps}
    />
  );
}

function ComboboxChips(
  props: React.ComponentPropsWithRef<typeof ComboboxPrimitive.Chips> &
    ComboboxPrimitive.Chips.Props
) {
  const { className, ...chipsProps } = props;

  return (
    <ComboboxPrimitive.Chips
      data-slot="combobox-chips"
      className={cn(
        'flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-border-default bg-background-base px-2.5 py-1.5 text-sm text-text-primary transition-all duration-200 hover:border-border-dark focus-within:border-border-dark focus-within:ring-0.4 has-aria-invalid:border-error/90 has-aria-invalid:focus-within:border-error has-aria-invalid:focus-within:ring-error/20 has-data-[slot=combobox-chip]:px-1.5',
        className
      )}
      {...chipsProps}
    />
  );
}

function ComboboxChip(
  props: ComboboxPrimitive.Chip.Props & {
    showRemove?: boolean;
  }
) {
  const { className, children, showRemove = true, ...chipProps } = props;

  return (
    <ComboboxPrimitive.Chip
      data-slot="combobox-chip"
      className={cn(
        'flex h-6 w-fit items-center justify-center gap-1 rounded-md bg-secondary px-2 text-xs font-medium whitespace-nowrap text-secondary-foreground has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50 has-data-[slot=combobox-chip-remove]:pe-1',
        className
      )}
      {...chipProps}
    >
      {children}
      {showRemove && (
        <ComboboxPrimitive.ChipRemove
          render={
            <button
              type="button"
              className="flex size-5 items-center justify-center rounded-md text-text-tertiary transition-colors duration-150 hover:bg-secondary-active hover:text-text-primary"
            />
          }
          className="ms-0.5 opacity-60 hover:opacity-100"
          data-slot="combobox-chip-remove"
        >
          <XIcon className="pointer-events-none size-3" weight="bold" />
        </ComboboxPrimitive.ChipRemove>
      )}
    </ComboboxPrimitive.Chip>
  );
}

function ComboboxChipsInput(props: ComboboxPrimitive.Input.Props) {
  const { className, ...inputProps } = props;

  return (
    <ComboboxPrimitive.Input
      data-slot="combobox-chip-input"
      className={cn(
        'min-w-16 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary',
        className
      )}
      {...inputProps}
    />
  );
}

function useComboboxAnchor() {
  return React.useRef<HTMLDivElement | null>(null);
}

export {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor
};
