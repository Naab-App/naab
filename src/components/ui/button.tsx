import * as React from 'react';
import {
  CaretDownIcon,
  CaretUpIcon,
  type Icon,
  type IconProps
} from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { AnimatePresence, motion } from 'motion/react';
import {
  LoadingSpinner,
  type LoadingSpinnerProps
} from '@/components/common/loading-spinner';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';

const buttonVariants = cva(
  'relative flex gap-x-2 full-center group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-transparent duration-100 overflow-hidden',
  {
    variants: {
      variant: {
        default:
          'bg-background-base hover:bg-background-surface active:bg-background-elevated focus-visible:ring-border-default/50',
        primary:
          'text-primary-foreground hover:bg-primary-hover active:bg-primary-active bg-primary focus-visible:bg-primary/70 border-transparent',
        secondary:
          'text-secondary-foreground active:bg-secondary-active hover:bg-secondary-hover bg-secondary focus-visible:bg-secondary/70 border-secondary',
        outline:
          'bg-background-base border-border-default active:bg-background-elevated hover:bg-background-surface',
        ghost:
          'hover:text-secondary-foreground hover:bg-secondary active:bg-secondary-active focus-visible:bg-secondary',
        link: 'justify-start w-fit gap-x-1 hover:underline focus-visible:underline focus-visible:opacity-70 focus-visible:ring-0 underline-offset-2',
        pagination:
          'text-text-secondary hover:bg-background-elevated bg-background-surface border-border-default text-sm font-medium min-w-10 h-10',
        paginationActive:
          'text-primary bg-secondary hover:bg-secondary-hover border-primary/30 text-sm font-medium min-w-10 h-10',
        destructive:
          'text-white bg-destructive border-destructive hover:bg-destructive/90 focus-visible:ring-destructive/50',
        success:
          'text-success bg-success/8 border-success/22 hover:border-success/32 hover:bg-success/12 active:bg-success/12 focus-visible:ring-success/20',
        lightDestructive:
          'text-destructive bg-destructive/10 hover:bg-destructive/15 active:bg-destructive/15 focus-visible:ring-destructive/30',
        emptyDestructive:
          'text-destructive hover:bg-destructive/10 active:bg-destructive/15 focus-visible:ring-destructive/30'
      },
      size: {
        equal: 'p-2 text-sm font-medium',
        iconXs: 'size-7 p-0 text-xs',
        iconSm: 'size-8 p-0 text-sm',
        iconMd: 'size-10 p-0 text-sm',
        iconLg: 'size-10 p-0 text-sm',
        iconMdResponsive: 'size-9 md:size-10 p-0 text-sm',
        xs: 'h-7 px-2 text-xs font-medium',
        sm: 'h-8 px-2 text-sm gap-x-1.5',
        smMd: 'h-9 px-3 text-sm gap-x-1.5',
        smWide: 'h-8 px-4 text-sm gap-x-1.5',
        md: 'h-10 px-2',
        lg: 'py-2 px-4 text-sm h-9',
        lgp: 'py-2 px-4 text-sm h-10',
        xl: 'py-2 px-4 text-sm h-11',
        '2xl': 'py-3 px-4 text-base h-12 font-medium',
        link: 'p-0 text-base',
        linkSm: 'p-0 text-sm'
      },
      layout: {
        default: '',
        full: 'w-full',
        grow: 'flex-1',
        dialogAction: 'min-w-18 flex-1',
        dialogActionDesktop: 'min-w-18 flex-1 hidden md:flex'
      },
      weight: {
        default: '',
        medium: 'font-medium'
      },
      disabled: {
        true: 'opacity-50 pointer-events-none'
      },
      roundness: {
        default: 'rounded-lg',
        full: 'rounded-full'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'lg',
      layout: 'default',
      weight: 'default',
      roundness: 'default'
    }
  }
);

const DEFAULT_ICON_PROPS: IconProps = {
  weight: 'duotone',
  className: 'size-5 shrink-0'
};

const SPRING_TRANSITION = {
  type: 'spring',
  stiffness: 400,
  damping: 25,
  mass: 0.8
} as const;

/** Opacity-only swap so prefix icons (e.g. Google) don’t scale when showing the spinner */
const PREFIX_ICON_SWAP_VARIANTS = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 }
} as const;

const PREFIX_ICON_SWAP_TRANSITION = {
  duration: 0.2,
  ease: 'easeInOut'
} as const;

const SPINNER_SLIDE_VARIANTS = {
  initial: { width: 0, opacity: 0, scale: 0.5 },
  animate: { width: 'auto', opacity: 1, scale: 1 },
  exit: { width: 0, opacity: 0, scale: 0.5 }
};

function renderIcon(
  icon: Icon | React.ReactNode,
  iconProps?: Partial<IconProps>
) {
  if (React.isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === 'function' || typeof icon === 'object') {
    return React.createElement(icon as Icon, {
      ...DEFAULT_ICON_PROPS,
      ...iconProps,
      className: cn(DEFAULT_ICON_PROPS.className, iconProps?.className)
    });
  }

  return icon;
}

function shouldWrapButtonLabel(children: React.ReactNode): boolean {
  const visibleChildren = React.Children.toArray(children).filter(
    (child) => typeof child !== 'boolean'
  );
  if (visibleChildren.length !== 1) {
    return false;
  }
  const [onlyChild] = visibleChildren;

  return typeof onlyChild === 'string' || typeof onlyChild === 'number';
}

export type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    suffixIcon?: Icon | React.ReactNode;
    prefixIcon?: Icon | React.ReactNode;
    prefixIconProps?: Partial<IconProps>;
    suffixIconProps?: Partial<IconProps>;
    loading?: boolean;
    loadingProps?: Partial<LoadingSpinnerProps>;
  };

function Button(props: ButtonProps) {
  const {
    className,
    variant,
    size,
    layout,
    weight,
    roundness,
    suffixIcon,
    prefixIcon,
    prefixIconProps,
    suffixIconProps,
    disabled,
    loading,
    loadingProps,
    children,
    onClick,
    onPointerDown,
    ...buttonProps
  } = props;

  const {
    className: loadingClassName,
    color: loadingColor,
    ...restLoadingProps
  } = loadingProps ?? {};

  const spinnerColorByVariant =
    variant === 'primary'
      ? 'primaryForeground'
      : variant === 'destructive'
        ? 'white'
        : 'default';
  const resolvedSpinnerColor = loadingColor ?? spinnerColorByVariant;

  const isLinkVariant = variant === 'link';
  const hasPrefixIcon = Boolean(prefixIcon);
  const showInlineSpinner = loading && !hasPrefixIcon && !isLinkVariant;
  const showPrefixSpinner = loading && hasPrefixIcon && !isLinkVariant;
  const shouldWrapLabel = shouldWrapButtonLabel(children);

  return (
    <button
      data-slot="button"
      data-loading={loading ? '' : undefined}
      className={cn(
        buttonVariants({
          variant,
          size,
          layout,
          weight,
          roundness,
          disabled: disabled || loading
        }),
        isLinkVariant && 'transition-opacity duration-150',
        isLinkVariant && loading && 'opacity-70',
        className
      )}
      disabled={disabled || loading}
      {...buttonProps}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (e.defaultPrevented || disabled || loading) {
          return;
        }
        hapticFromPointerEvent(e);
      }}
      onClick={onClick}
    >
      {hasPrefixIcon && (
        <span className="relative flex items-center justify-center size-5 shrink-0">
          <AnimatePresence initial={false}>
            {showPrefixSpinner ? (
              <motion.span
                key="spinner"
                className="absolute inset-0 flex items-center justify-center"
                variants={PREFIX_ICON_SWAP_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={PREFIX_ICON_SWAP_TRANSITION}
              >
                <LoadingSpinner
                  className={cn('size-5', loadingClassName)}
                  color={resolvedSpinnerColor}
                  size="xxs"
                  removePadding
                  {...restLoadingProps}
                />
              </motion.span>
            ) : (
              <motion.span
                key="icon"
                className="absolute inset-0 flex items-center justify-center"
                variants={PREFIX_ICON_SWAP_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={PREFIX_ICON_SWAP_TRANSITION}
              >
                {renderIcon(prefixIcon, prefixIconProps)}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      )}
      <AnimatePresence mode="wait" initial={false}>
        {showInlineSpinner && (
          <motion.span
            key="inline-spinner"
            className="flex items-center justify-center overflow-hidden"
            variants={SPINNER_SLIDE_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={SPRING_TRANSITION}
          >
            <LoadingSpinner
              className={cn('size-5', loadingClassName)}
              color={resolvedSpinnerColor}
              size="xxs"
              removePadding
              {...restLoadingProps}
            />
          </motion.span>
        )}
      </AnimatePresence>
      {shouldWrapLabel ? (
        <span className="truncate min-w-0">{children}</span>
      ) : (
        children
      )}
      {suffixIcon && renderIcon(suffixIcon, suffixIconProps)}
    </button>
  );
}

export interface SecondaryAction {
  label: string;
  onClick: () => void;
  icon?: Icon;
  disabled?: boolean;
}

export type SplitButtonProps = Omit<
  ButtonProps,
  'suffixIcon' | 'suffixIconProps' | 'layout' | 'weight'
> & {
  secondaryActions: SecondaryAction[];
  chevronDirection?: 'up' | 'down';
  menuAlign?: 'start' | 'center' | 'end';
};

const SPLIT_WRAPPER_VARIANTS: Record<string, string> = {
  default: 'bg-background-base',
  primary: 'text-primary-foreground bg-primary border-transparent',
  secondary: 'text-secondary-foreground bg-secondary border-secondary',
  outline: 'bg-background-base border-border-default',
  ghost: '',
  destructive: 'text-white bg-destructive border-destructive',
  success:
    'text-success bg-success/8 border-success/22 hover:border-success/32 hover:bg-success/12 active:bg-success/12',
  lightDestructive: 'text-destructive bg-destructive/10',
  emptyDestructive: 'text-destructive'
};

const SPLIT_SIZE_MAP: Record<
  string,
  { wrapper: string; mainPx: string; chevronPx: string }
> = {
  equal: {
    wrapper: 'text-sm font-medium',
    mainPx: 'px-2',
    chevronPx: 'px-1.5'
  },
  xs: {
    wrapper: 'h-7 text-xs font-medium',
    mainPx: 'px-2',
    chevronPx: 'px-1.5'
  },
  sm: { wrapper: 'h-8 text-sm', mainPx: 'px-2', chevronPx: 'px-1.5' },
  md: { wrapper: 'h-10', mainPx: 'px-2', chevronPx: 'px-2' },
  lg: { wrapper: 'h-9 text-sm', mainPx: 'px-3', chevronPx: 'px-2' },
  lgp: { wrapper: 'h-10 text-sm', mainPx: 'px-3', chevronPx: 'px-2' },
  xl: { wrapper: 'h-11 text-sm', mainPx: 'px-4', chevronPx: 'px-2' },
  '2xl': {
    wrapper: 'h-12 text-base font-medium',
    mainPx: 'px-4',
    chevronPx: 'px-3'
  }
};

const DARK_BG_VARIANTS = new Set(['primary', 'destructive']);

function SplitButton(props: SplitButtonProps) {
  const {
    secondaryActions,
    chevronDirection = 'down',
    menuAlign = 'end',
    className,
    id,
    style,
    variant,
    size,
    roundness,
    prefixIcon,
    prefixIconProps,
    disabled,
    loading,
    loadingProps,
    children,
    onClick,
    onPointerDown,
    ...mainButtonProps
  } = props;

  const resolvedVariant = variant ?? 'default';
  const resolvedSize = size ?? 'lg';
  const isDarkVariant = DARK_BG_VARIANTS.has(resolvedVariant);
  const isDisabled = disabled || loading;

  const zoneHoverClasses = isDarkVariant
    ? 'hover:bg-white/10 active:bg-white/15 data-[popup-open]:bg-white/15'
    : 'hover:bg-black/[0.04] active:bg-black/[0.07] data-[popup-open]:bg-black/[0.07]';

  const wrapperVariant = SPLIT_WRAPPER_VARIANTS[resolvedVariant] ?? '';
  const sizeClasses = SPLIT_SIZE_MAP[resolvedSize] ?? {
    wrapper: 'h-9 text-sm',
    mainPx: 'px-3',
    chevronPx: 'px-2'
  };

  const ChevronIcon = chevronDirection === 'up' ? CaretUpIcon : CaretDownIcon;
  const menuSide =
    chevronDirection === 'up' ? ('top' as const) : ('bottom' as const);

  const {
    className: loadingClassName,
    color: loadingColor,
    ...restLoadingProps
  } = loadingProps ?? {};

  const spinnerColorByVariant =
    resolvedVariant === 'primary'
      ? 'primaryForeground'
      : resolvedVariant === 'destructive'
        ? 'white'
        : 'default';
  const resolvedSpinnerColor = loadingColor ?? spinnerColorByVariant;

  const hasPrefixIcon = Boolean(prefixIcon);
  const showInlineSpinner = loading && !hasPrefixIcon;
  const showPrefixSpinner = loading && hasPrefixIcon;
  const shouldWrapLabel = shouldWrapButtonLabel(children);

  return (
    <Menu>
      <div
        id={id}
        style={style}
        data-slot="split-button"
        data-loading={loading ? '' : undefined}
        className={cn(
          'relative inline-flex items-center border border-transparent overflow-hidden transition-all duration-100',
          roundness === 'full' ? 'rounded-full' : 'rounded-lg',
          wrapperVariant,
          sizeClasses.wrapper,
          isDisabled && 'opacity-50 pointer-events-none',
          className
        )}
      >
        <button
          {...mainButtonProps}
          type={mainButtonProps.type ?? 'button'}
          className={cn(
            'flex items-center justify-center gap-x-2 h-full cursor-pointer outline-none transition-colors duration-100',
            sizeClasses.mainPx,
            zoneHoverClasses,
            'focus-visible:ring-2 focus-visible:ring-inset',
            isDarkVariant
              ? 'focus-visible:ring-white/25'
              : 'focus-visible:ring-black/10'
          )}
          disabled={isDisabled}
          onPointerDown={(e) => {
            onPointerDown?.(e);
            if (e.defaultPrevented || isDisabled) {
              return;
            }
            hapticFromPointerEvent(e);
          }}
          onClick={onClick}
        >
          {hasPrefixIcon && (
            <span className="relative flex items-center justify-center size-5 shrink-0">
              <AnimatePresence initial={false}>
                {showPrefixSpinner ? (
                  <motion.span
                    key="spinner"
                    className="absolute inset-0 flex items-center justify-center"
                    variants={PREFIX_ICON_SWAP_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={PREFIX_ICON_SWAP_TRANSITION}
                  >
                    <LoadingSpinner
                      className={cn('size-5', loadingClassName)}
                      color={resolvedSpinnerColor}
                      size="xxs"
                      removePadding
                      {...restLoadingProps}
                    />
                  </motion.span>
                ) : (
                  <motion.span
                    key="icon"
                    className="absolute inset-0 flex items-center justify-center"
                    variants={PREFIX_ICON_SWAP_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={PREFIX_ICON_SWAP_TRANSITION}
                  >
                    {renderIcon(prefixIcon, prefixIconProps)}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          )}
          <AnimatePresence mode="wait" initial={false}>
            {showInlineSpinner && (
              <motion.span
                key="inline-spinner"
                className="flex items-center justify-center overflow-hidden"
                variants={SPINNER_SLIDE_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={SPRING_TRANSITION}
              >
                <LoadingSpinner
                  className={cn('size-5', loadingClassName)}
                  color={resolvedSpinnerColor}
                  size="xxs"
                  removePadding
                  {...restLoadingProps}
                />
              </motion.span>
            )}
          </AnimatePresence>
          {shouldWrapLabel ? (
            <span className="truncate min-w-0">{children}</span>
          ) : (
            children
          )}
        </button>
        <div
          className={cn(
            'w-px self-stretch shrink-0',
            isDarkVariant ? 'bg-current opacity-20' : 'bg-border-default'
          )}
        />
        <MenuTrigger
          className={cn(
            'flex items-center justify-center h-full cursor-pointer outline-none transition-colors duration-100',
            sizeClasses.chevronPx,
            zoneHoverClasses,
            'focus-visible:ring-2 focus-visible:ring-inset',
            isDarkVariant
              ? 'focus-visible:ring-white/25'
              : 'focus-visible:ring-black/10'
          )}
          disabled={isDisabled}
        >
          <ChevronIcon weight="bold" className="size-3.5 shrink-0" />
        </MenuTrigger>
      </div>
      <MenuPopup side={menuSide} align={menuAlign} sideOffset={4}>
        {secondaryActions.map((action, index) => (
          <MenuItem
            key={index}
            disabled={action.disabled}
            onClick={action.onClick}
          >
            {action.icon && renderIcon(action.icon)}
            {action.label}
          </MenuItem>
        ))}
      </MenuPopup>
    </Menu>
  );
}

export { Button, SplitButton, buttonVariants };
