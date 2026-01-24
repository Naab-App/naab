import * as React from 'react';
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { CaretDownIcon, CaretUpIcon, CheckIcon, XIcon } from '@phosphor-icons/react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { AnimatePresence, motion } from 'motion/react';

import { useBreakpoint } from '@/hooks/common';
import { cn } from '@/utils/common';

// ============================================================================
// Mobile Select Context
// ============================================================================

interface MobileSelectContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  value?: string;
  onValueChange?: (value: string, label?: string) => void;
  title?: string;
  registerContent: (content: React.ReactNode) => void;
  selectedLabel?: string;
  registerItem: (value: string, label: string) => void;
}

const MobileSelectContext = createContext<MobileSelectContextValue | null>(null);

function useMobileSelect() {
  return useContext(MobileSelectContext);
}

// ============================================================================
// Sliding Highlight Context (Desktop)
// ============================================================================

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface SelectHighlightContextValue {
  highlightRect: HighlightRect | null;
  setHighlightRect: (rect: HighlightRect | null) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const SelectHighlightContext =
  createContext<SelectHighlightContextValue | null>(null);

function useSelectHighlight() {
  return useContext(SelectHighlightContext);
}

function useSelectItemHighlight() {
  const highlightContext = useSelectHighlight();
  const itemRef = useRef<HTMLDivElement>(null);

  const onMouseEnter = useCallback(() => {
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

// ============================================================================
// Mobile Bottom Sheet Animation
// ============================================================================

const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

const CONTENT_ANIMATION_MOBILE = {
  initial: { opacity: 0, y: '100%' },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: '100%' },
  transition: { duration: 0.2, ease: 'easeOut' as const }
};

// ============================================================================
// Mobile Sheet Component (rendered by Select)
// ============================================================================

interface MobileSelectSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

function MobileSelectSheet(props: MobileSelectSheetProps) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence mode="wait">
      {props.open ? (
        <div key="mobile-select-sheet" className="fixed inset-0 z-50" style={{ direction: 'rtl' }}>
          {/* Overlay */}
          <motion.div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            initial={OVERLAY_ANIMATION.initial}
            animate={OVERLAY_ANIMATION.animate}
            exit={OVERLAY_ANIMATION.exit}
            transition={OVERLAY_ANIMATION.transition}
            onClick={props.onClose}
          />
          {/* Content */}
          <motion.div
            data-slot="select-content-mobile"
            className="fixed inset-x-0 bottom-0 bg-background rounded-t-2xl border shadow-lg max-h-[70dvh] overflow-hidden flex flex-col"
            initial={CONTENT_ANIMATION_MOBILE.initial}
            animate={CONTENT_ANIMATION_MOBILE.animate}
            exit={CONTENT_ANIMATION_MOBILE.exit}
            transition={CONTENT_ANIMATION_MOBILE.transition}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
              <h3 className="text-base font-semibold text-text-primary">
                {props.title || 'اختر'}
              </h3>
              <button
                type="button"
                className="flex items-center justify-center cursor-pointer size-8 rounded-lg hover:bg-background-subtle transition-colors"
                onClick={props.onClose}
              >
                <XIcon className="size-5 text-text-secondary" weight="bold" />
              </button>
            </div>
            {/* Options */}
            <div className="flex-1 overflow-y-auto p-2">
              {props.children}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

// ============================================================================
// Select Components
// ============================================================================

function Select({
  children,
  value,
  defaultValue,
  onValueChange,
  open: controlledOpen,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  const { isMobile } = useBreakpoint();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileContent, setMobileContent] = useState<React.ReactNode>(null);
  const [mobileTitle, setMobileTitle] = useState<string | undefined>();
  const [selectedLabel, setSelectedLabel] = useState<string | undefined>();
  const itemLabelsRef = useRef<Map<string, string>>(new Map());

  const handleSetOpen = useCallback((open: boolean) => {
    setMobileOpen(open);
    onOpenChange?.(open);
  }, [onOpenChange]);

  const handleValueChange = useCallback((newValue: string, label?: string) => {
    // Update the selected label
    const newLabel = label || itemLabelsRef.current.get(newValue);
    if (newLabel) {
      setSelectedLabel(newLabel);
    }
    // Close first, then change value to ensure proper state update
    handleSetOpen(false);
    // Use requestAnimationFrame to ensure close happens first
    requestAnimationFrame(() => {
      onValueChange?.(newValue);
    });
  }, [onValueChange, handleSetOpen]);

  const registerContent = useCallback((content: React.ReactNode) => {
    setMobileContent(content);
  }, []);

  const registerItem = useCallback((itemValue: string, label: string) => {
    itemLabelsRef.current.set(itemValue, label);
    // If this is the current value and we don't have a label, set it
    if (itemValue === value && !selectedLabel) {
      setSelectedLabel(label);
    }
  }, [value, selectedLabel]);

  // Update selected label when value changes externally
  React.useEffect(() => {
    if (value && itemLabelsRef.current.has(value)) {
      setSelectedLabel(itemLabelsRef.current.get(value));
    }
  }, [value]);

  if (isMobile) {
    return (
      <MobileSelectContext.Provider
        value={{
          open: mobileOpen,
          setOpen: handleSetOpen,
          value,
          onValueChange: handleValueChange,
          registerContent,
          selectedLabel,
          registerItem
        }}
      >
        {children}
        <MobileSelectSheet
          open={mobileOpen}
          onClose={() => handleSetOpen(false)}
          title={mobileTitle}
        >
          {mobileContent}
        </MobileSelectSheet>
      </MobileSelectContext.Provider>
    );
  }

  return (
    <SelectPrimitive.Root
      data-slot="select"
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      open={controlledOpen}
      onOpenChange={onOpenChange}
      {...props}
    >
      {children}
    </SelectPrimitive.Root>
  );
}

function SelectGroup({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  const mobileContext = useMobileSelect();
  if (mobileContext) {
    return <div data-slot="select-group" {...props} />;
  }
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function SelectValue({
  placeholder,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  const mobileContext = useMobileSelect();

  if (mobileContext) {
    // On mobile, show the selected label, children, or placeholder
    const displayValue = mobileContext.selectedLabel || children || placeholder;
    return (
      <span data-slot="select-value" {...props}>
        {displayValue}
      </span>
    );
  }

  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      placeholder={placeholder}
      {...props}
    >
      {children}
    </SelectPrimitive.Value>
  );
}

function SelectTrigger({
  className,
  size = 'default',
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: 'sm' | 'default';
}) {
  const mobileContext = useMobileSelect();

  if (mobileContext) {
    return (
      <button
        type="button"
        data-slot="select-trigger"
        data-size={size}
        className={cn(
          'h-10 flex items-center justify-between direction-rtl px-3 gap-x-3 rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-transparent duration-200 bg-background-base border-border-default',
          className
        )}
        onClick={() => mobileContext.setOpen(true)}
        {...props}
      >
        {children}
        <CaretDownIcon className="size-4 opacity-50" weight="regular" />
      </button>
    );
  }

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        'h-10 flex items-center justify-between direction-rtl px-3 gap-x-3 rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-transparent duration-200 bg-background-base border-border-default',
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <CaretDownIcon className="size-4 opacity-50" weight="regular" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  position = 'popper',
  align = 'center',
  title,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content> & {
  title?: string;
}) {
  const mobileContext = useMobileSelect();
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(
    null
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const contextValue = React.useMemo(
    () => ({ highlightRect, setHighlightRect, containerRef }),
    [highlightRect]
  );

  // Register content with parent Select on mobile
  React.useEffect(() => {
    if (mobileContext) {
      mobileContext.registerContent(children);
    }
  }, [mobileContext, children]);

  if (mobileContext) {
    // Content is rendered by the parent Select via MobileSelectSheet
    return null;
  }

  return (
    <SelectHighlightContext.Provider value={contextValue}>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          data-slot="select-content"
          className={cn(
            'bg-background-base text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-(--radix-select-content-available-height) min-w-32 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border shadow-md',
            position === 'popper' &&
            'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
            className
          )}
          position={position}
          align={align}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.Viewport
            ref={containerRef}
            className={cn(
              'relative p-1',
              position === 'popper' &&
              'h-(--radix-select-trigger-height) w-full min-w-(--radix-select-trigger-width) scroll-my-1'
            )}
            onMouseLeave={() => setHighlightRect(null)}
          >
            <AnimatePresence>
              {highlightRect && (
                <motion.div
                  key="select-highlight"
                  className="pointer-events-none absolute z-0 rounded-sm bg-secondary"
                  initial={false}
                  animate={{
                    x: highlightRect.left,
                    y: highlightRect.top,
                    width: highlightRect.width,
                    height: highlightRect.height,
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
            {children}
          </SelectPrimitive.Viewport>
          <SelectScrollDownButton />
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectHighlightContext.Provider>
  );
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  const mobileContext = useMobileSelect();
  if (mobileContext) {
    return (
      <div
        data-slot="select-label"
        className={cn('text-muted-foreground px-2 py-1.5 text-xs', className)}
        {...props}
      />
    );
  }
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn('text-muted-foreground px-2 py-1.5 text-xs', className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  value,
  onMouseEnter: onMouseEnterProp,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  const mobileContext = useMobileSelect();
  const { itemRef, onMouseEnter } = useSelectItemHighlight();

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    onMouseEnter();
    onMouseEnterProp?.(e);
  };

  if (mobileContext) {
    const isSelected = mobileContext.value === value;
    // Exclude onMouseEnter for mobile since button types differ from Radix Item
    const { onMouseEnter: _onMouseEnter, ...mobileProps } = props;
    return (
      <button
        type="button"
        data-slot="select-item"
        className={cn(
          'relative w-full direction-rtl cursor-pointer flex items-center gap-3 rounded-lg px-3 py-3 text-base outline-hidden select-none transition-colors',
          isSelected ? 'bg-secondary text-secondary-foreground' : 'hover:bg-background-subtle',
          className
        )}
        onClick={() => mobileContext.onValueChange?.(value, labelText)}
        {...mobileProps}
      >
        <span className="flex-1 text-start">{children}</span>
        {isSelected && (
          <CheckIcon className="size-5 shrink-0" weight="bold" />
        )}
      </button>
    );
  }

  return (
    <SelectPrimitive.Item
      ref={itemRef}
      data-slot="select-item"
      value={value}
      className={cn(
        "relative z-10 direction-rtl cursor-pointer focus:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground flex w-full items-center gap-2 rounded-sm py-1.5 ps-2 pe-8 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      onMouseEnter={handleMouseEnter}
      {...props}
    >
      <span className="absolute end-2 flex size-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" weight="regular" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  const mobileContext = useMobileSelect();
  if (mobileContext) {
    return (
      <div
        data-slot="select-separator"
        className={cn('bg-border pointer-events-none -mx-1 my-1 h-px', className)}
        {...props}
      />
    );
  }
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn('bg-border pointer-events-none -mx-1 my-1 h-px', className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        'flex cursor-default items-center justify-center py-1',
        className
      )}
      {...props}
    >
      <CaretUpIcon className="size-4" weight="regular" />
    </SelectPrimitive.ScrollUpButton>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        'flex cursor-default items-center justify-center py-1',
        className
      )}
      {...props}
    >
      <CaretDownIcon className="size-4" weight="regular" />
    </SelectPrimitive.ScrollDownButton>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue
};
