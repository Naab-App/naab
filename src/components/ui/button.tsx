import * as React from 'react';

import { type Icon, type IconProps } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { AnimatePresence, motion } from 'framer-motion';

import {
  LoadingSpinner,
  type LoadingSpinnerProps
} from '../common/loading-spinner';
import { useDialogSubmitStore } from '@/stores/dialog-submit';
import { cn } from '@/utils/common';

const buttonVariants = cva(
  'relative flex full-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-transparent duration-100 overflow-hidden',
  {
    variants: {
      variant: {
        default:
          'bg-background-base hover:bg-background-surface active:bg-background-elevated focus-visible:ring-border-default/50',
        primary:
          'text-text-inverted hover:bg-primary-hover active:bg-primary-active bg-primary focus-visible:bg-primary/70 border-primary',
        secondary:
          'text-secondary-foreground active:bg-secondary-active hover:bg-secondary-hover bg-secondary focus-visible:bg-secondary/70 border-secondary',
        outline:
          'bg-background-base border-border-default active:bg-background-elevated hover:bg-background-surface',
        ghost:
          'hover:text-secondary-foreground hover:bg-secondary active:bg-secondary-active focus-visible:bg-secondary',
        link: 'justify-start w-fit gap-x-1',
        pagination:
          'text-text-secondary hover:bg-background-elevated bg-background-surface border-border-default text-sm font-medium min-w-10 h-10',
        paginationActive:
          'text-primary bg-secondary hover:bg-secondary-hover border-primary/30 text-sm font-medium min-w-10 h-10',
        destructive:
          'text-white bg-destructive border-destructive hover:bg-destructive/90 focus-visible:ring-destructive/50',
        lightDestructive:
          'text-text-secondary hover:text-destructive hover:bg-destructive/10 active:bg-destructive/20 focus-visible:ring-destructive/30'
      },
      size: {
        equal: 'p-2 text-sm font-medium',
        xs: 'h-7 px-2 text-xs font-medium',
        sm: 'h-8 px-2.5 text-sm gap-x-1.5',
        md: 'h-10 px-2.5',
        lg: 'py-2 px-4 text-sm h-9',
        lgp: 'py-2 px-4 text-sm h-10',
        xl: 'py-2 px-4 text-sm h-11',
        '2xl': 'py-3 px-4 text-base h-12 font-medium',
        link: 'p-0 text-base'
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

const ICON_SWAP_VARIANTS = {
  initial: { scale: 0.4, opacity: 0, filter: 'blur(4px)' },
  animate: { scale: 1, opacity: 1, filter: 'blur(0px)' },
  exit: { scale: 0.4, opacity: 0, filter: 'blur(4px)' }
};

const SPINNER_SLIDE_VARIANTS = {
  initial: { width: 0, opacity: 0, scale: 0.5 },
  animate: { width: 'auto', opacity: 1, scale: 1 },
  exit: { width: 0, opacity: 0, scale: 0.5 }
};

export type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    suffixIcon?: Icon | React.ReactNode;
    prefixIcon?: Icon | React.ReactNode;
    prefixIconProps?: Partial<IconProps>;
    suffixIconProps?: Partial<IconProps>;
    loading?: boolean;
    loadingProps?: Partial<LoadingSpinnerProps>;
    /** Whether this button should respond to Enter key press with scale animation */
    respondToEnter?: boolean;
  };

function Button(props: ButtonProps) {
  const {
    className,
    variant,
    size,
    roundness,
    suffixIcon,
    prefixIcon,
    prefixIconProps,
    suffixIconProps,
    disabled,
    loading,
    loadingProps,
    respondToEnter,
    children,
    ...buttonProps
  } = props;

  const isEnterPressed = useDialogSubmitStore((state) => state.isEnterPressed);
  const hasHandlers = useDialogSubmitStore((state) => state.handlers.size > 0);

  // Determine if this button should show the enter animation
  // By default, primary variant buttons respond to enter
  const shouldRespondToEnter =
    respondToEnter ?? (variant === 'primary' || variant === 'destructive');
  const showEnterAnimation =
    shouldRespondToEnter && isEnterPressed && hasHandlers && !disabled;

  const renderIcon = (
    icon: Icon | React.ReactNode,
    iconProps?: Partial<IconProps>
  ) => {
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
  };

  const { className: loadingClassName, ...restLoadingProps } =
    loadingProps ?? {};

  const isLinkVariant = variant === 'link';
  const hasPrefixIcon = Boolean(prefixIcon);
  const showInlineSpinner = loading && !hasPrefixIcon && !isLinkVariant;
  const showPrefixSpinner = loading && hasPrefixIcon && !isLinkVariant;

  return (
    <button
      data-slot="button"
      data-loading={loading ? '' : undefined}
      className={cn(
        buttonVariants({
          variant,
          size,
          roundness,
          disabled: disabled || loading
        }),
        showEnterAnimation && 'scale-[0.99]',
        isLinkVariant && 'transition-opacity duration-150',
        isLinkVariant && loading && 'opacity-70',
        className
      )}
      disabled={disabled || loading}
      {...buttonProps}
    >
      {hasPrefixIcon && (
        <span className="relative flex items-center justify-center size-5 shrink-0">
          <AnimatePresence mode="wait" initial={false}>
            {showPrefixSpinner ? (
              <motion.span
                key="spinner"
                className="absolute inset-0 flex items-center justify-center"
                variants={ICON_SWAP_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={SPRING_TRANSITION}
              >
                <LoadingSpinner
                  className={cn('size-5', loadingClassName)}
                  color="white"
                  size="xxs"
                  removePadding
                  {...restLoadingProps}
                />
              </motion.span>
            ) : (
              <motion.span
                key="icon"
                className="absolute inset-0 flex items-center justify-center"
                variants={ICON_SWAP_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={SPRING_TRANSITION}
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
              color="white"
              size="xxs"
              removePadding
              {...restLoadingProps}
            />
          </motion.span>
        )}
      </AnimatePresence>
      {children}
      {suffixIcon && renderIcon(suffixIcon, suffixIconProps)}
    </button>
  );
}

export { Button, buttonVariants };
