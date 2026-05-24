import * as React from 'react';
import type { Icon, IconProps } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import {
  DynamicTooltipProvider,
  type DynamicTooltipProviderProps,
  DynamicTooltipTrigger,
  useOptionalDynamicTooltipHandleContext
} from '@/components/common/dynamic-tooltip-stable';
import {
  LoadingSpinner,
  type LoadingSpinnerProps
} from '@/components/common/loading-spinner';
import {
  Tooltip,
  TooltipCreateHandle,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';

const ICON_BUTTON_TOOLTIP_DELAY_MS = 1000;

const iconButtonVariants = cva(
  'relative inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent outline-none cursor-pointer transition-all duration-100 overflow-hidden focus-visible:ring-0.4',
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
        destructive:
          'text-white bg-destructive border-destructive hover:bg-destructive/90 focus-visible:ring-destructive/50',
        success:
          'text-success bg-success/8 border-success/22 hover:border-success/32 hover:bg-success/12 active:bg-success/12 focus-visible:ring-success/20',
        lightDestructive:
          'text-destructive bg-destructive/10 hover:bg-destructive/15 active:bg-destructive/15 focus-visible:ring-destructive/30',
        emptyDestructive:
          'text-destructive hover:bg-destructive/10 active:bg-destructive/15 focus-visible:ring-destructive/30',
        pagination:
          'text-text-secondary hover:bg-background-elevated bg-background-surface border-border-default',
        paginationActive:
          'text-primary bg-secondary hover:bg-secondary-hover border-primary/30'
      },
      size: {
        equal: 'size-9 p-0 text-sm',
        iconXs: 'size-7 p-0 text-xs',
        iconSm: 'size-8 p-0 text-sm',
        iconMd: 'size-10 p-0 text-sm',
        iconLg: 'size-10 p-0 text-sm',
        iconMdResponsive: 'size-9 md:size-10 p-0 text-sm'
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
      size: 'iconMd',
      roundness: 'default'
    }
  }
);

const DEFAULT_ICON_PROPS: IconProps = {
  weight: 'regular',
  className: 'size-5 shrink-0'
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

function hasOverlayTooltip(tooltip: React.ReactNode | undefined) {
  return (
    tooltip != null &&
    tooltip !== false &&
    !(typeof tooltip === 'string' && tooltip.length === 0)
  );
}

type TooltipHandle = ReturnType<typeof TooltipCreateHandle>;

function useTouchTooltipHold(options: {
  enabled: boolean;
  disabled: boolean;
  loading: boolean;
  tooltipHandle: TooltipHandle;
  tooltipTriggerId: string;
}) {
  const holdTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedByLongPressRef = React.useRef(false);

  const clearHoldTimer = () => {
    if (holdTimerRef.current != null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  React.useEffect(() => () => clearHoldTimer(), []);

  const onTouchPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (
      !options.enabled ||
      event.pointerType !== 'touch' ||
      options.disabled ||
      options.loading
    ) {
      return;
    }

    clearHoldTimer();
    openedByLongPressRef.current = false;
    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      openedByLongPressRef.current = true;
      options.tooltipHandle.open(options.tooltipTriggerId);
    }, ICON_BUTTON_TOOLTIP_DELAY_MS);
  };

  const onTouchPointerEnd = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!options.enabled || event.pointerType !== 'touch') {
      return;
    }

    clearHoldTimer();
    if (openedByLongPressRef.current) {
      openedByLongPressRef.current = false;
      options.tooltipHandle.close();
    }
  };

  return { onTouchPointerDown, onTouchPointerEnd };
}

export type IconButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof iconButtonVariants> & {
    icon?: Icon | React.ReactNode;
    iconProps?: Partial<IconProps>;
    tooltip?: React.ReactNode;
    tooltipContentProps?: Omit<
      React.ComponentProps<typeof TooltipPopup>,
      'children'
    >;
    loading?: boolean;
    loadingProps?: Partial<LoadingSpinnerProps>;
  };

type IconButtonTooltipGroupProps = DynamicTooltipProviderProps;

function IconButton(props: IconButtonProps) {
  const {
    icon,
    iconProps,
    tooltip,
    tooltipContentProps,
    className,
    variant,
    size,
    roundness,
    disabled,
    loading,
    loadingProps,
    children,
    onPointerDown,
    onPointerUp,
    onPointerCancel,
    ...buttonProps
  } = props;

  const tooltipHandle = React.useRef(TooltipCreateHandle()).current;
  const optionalDynamicTooltipHandleContext =
    useOptionalDynamicTooltipHandleContext();
  const tooltipTriggerId = React.useId().replace(/:/g, '');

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

  const iconNode =
    icon !== undefined ? renderIcon(icon, iconProps) : (children ?? null);
  const useOverlayTooltip = hasOverlayTooltip(tooltip);
  const useSharedTooltip =
    useOverlayTooltip && optionalDynamicTooltipHandleContext != null;
  const isInteractionDisabled = Boolean(disabled || loading);
  const activeTooltipHandle =
    optionalDynamicTooltipHandleContext ?? tooltipHandle;
  const touchTooltip = useTouchTooltipHold({
    enabled: useOverlayTooltip,
    disabled: Boolean(disabled),
    loading: Boolean(loading),
    tooltipHandle: activeTooltipHandle,
    tooltipTriggerId
  });

  const button = (
    <button
      {...buttonProps}
      data-slot="icon-button"
      data-loading={loading ? '' : undefined}
      className={cn(
        iconButtonVariants({
          variant,
          size,
          roundness,
          disabled: isInteractionDisabled
        }),
        variant === 'success' &&
          'border-transparent hover:border-transparent active:border-transparent',
        className
      )}
      disabled={isInteractionDisabled}
      onPointerDown={(event) => {
        touchTooltip.onTouchPointerDown(event);
        onPointerDown?.(event);
        if (event.defaultPrevented || isInteractionDisabled) {
          return;
        }
        hapticFromPointerEvent(event);
      }}
      onPointerUp={(event) => {
        touchTooltip.onTouchPointerEnd(event);
        onPointerUp?.(event);
      }}
      onPointerCancel={(event) => {
        touchTooltip.onTouchPointerEnd(event);
        onPointerCancel?.(event);
      }}
    >
      {loading ? (
        <LoadingSpinner
          className={cn('size-5', loadingClassName)}
          color={resolvedSpinnerColor}
          size="xxs"
          removePadding
          {...restLoadingProps}
        />
      ) : (
        iconNode
      )}
    </button>
  );

  if (!useOverlayTooltip) {
    return button;
  }

  if (useSharedTooltip) {
    return (
      <DynamicTooltipTrigger
        disabled={isInteractionDisabled}
        id={tooltipTriggerId}
        label={tooltip}
        render={button}
      />
    );
  }

  return (
    <TooltipProvider delay={ICON_BUTTON_TOOLTIP_DELAY_MS} timeout={0}>
      <Tooltip handle={tooltipHandle}>
        <TooltipTrigger
          delay={ICON_BUTTON_TOOLTIP_DELAY_MS}
          handle={tooltipHandle}
          id={tooltipTriggerId}
          render={button}
        />
        <TooltipPopup {...tooltipContentProps}>{tooltip}</TooltipPopup>
      </Tooltip>
    </TooltipProvider>
  );
}

function IconButtonTooltipGroup(props: IconButtonTooltipGroupProps) {
  return (
    <DynamicTooltipProvider
      {...props}
      align={props.align ?? 'start'}
      motionAxis={props.motionAxis ?? 'horizontal'}
      openDelay={props.openDelay ?? ICON_BUTTON_TOOLTIP_DELAY_MS}
      side={props.side ?? 'top'}
      sideOffset={props.sideOffset ?? 8}
    />
  );
}

export { IconButton, IconButtonTooltipGroup, iconButtonVariants };
