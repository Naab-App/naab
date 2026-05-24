'use no forget';

import * as React from 'react';
import {
  CheckCircleIcon,
  CircleNotchIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import {
  type ExternalToast,
  Toaster as SonnerRoot,
  type ToastT,
  type ToastToDismiss,
  type ToasterProps,
  toast as sonnerToast,
  useSonner
} from 'sonner-original';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';

const WRAPPER_BASE =
  'flex items-center justify-center size-8 rounded-lg shrink-0';

const ICON_FROM_SCALE = 0.9;

const ICON_MOTION = { duration: 0.18, ease: [0.4, 0, 0.2, 1] as const };

const TOAST_ELEMENT_SELECTOR = '[data-sonner-toast]';

const TOASTER_ELEMENT_SELECTOR = '[data-sonner-toaster]';

const DIALOG_TOASTER_ID_PREFIX = 'dialog-layer-';

const DEFAULT_TOASTER_Z_INDEX = 45;

const DIALOG_TOASTER_Z_INDEX = 70;

type TextDirection = 'ltr' | 'rtl';

type ToastType = NonNullable<ToastT['type']>;

const INTERACTIVE_TOAST_ELEMENT_SELECTOR = [
  'button',
  'a[href]',
  'input',
  'select',
  'textarea',
  'summary',
  '[role="button"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[contenteditable="true"]',
  '[data-button]',
  '[data-close-button]'
].join(', ');

const TOAST_ICON_CONFIG = [
  {
    type: 'success',
    wrapperClassName: 'bg-primary/10',
    iconClassName: 'text-primary',
    Icon: CheckCircleIcon
  },
  {
    type: 'error',
    wrapperClassName: 'bg-error/10 self-start',
    iconClassName: 'text-error',
    Icon: XCircleIcon
  },
  {
    type: 'warning',
    wrapperClassName: 'bg-warning/10',
    iconClassName: 'text-warning',
    Icon: WarningIcon
  },
  {
    type: 'info',
    wrapperClassName: 'bg-primary/10',
    iconClassName: 'text-primary',
    Icon: InfoIcon
  }
] as const;

function ToastMotionIcon(props: {
  wrapperClassName: string;
  iconClassName: string;
  Icon: typeof CheckCircleIcon;
}) {
  return (
    <span className={cn(WRAPPER_BASE, props.wrapperClassName)}>
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: ICON_FROM_SCALE }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_MOTION}
      >
        <props.Icon
          className={cn('size-4.5', props.iconClassName)}
          weight="duotone"
        />
      </motion.span>
    </span>
  );
}

const TOAST_ICONS: NonNullable<ToasterProps['icons']> = {
  ...Object.fromEntries(
    TOAST_ICON_CONFIG.map((config) => [
      config.type,
      <ToastMotionIcon
        key={`toast-${config.type}`}
        wrapperClassName={config.wrapperClassName}
        iconClassName={config.iconClassName}
        Icon={config.Icon}
      />
    ])
  ),
  loading: (
    <span
      className={cn(
        'sonner-loading-icon-slot',
        WRAPPER_BASE,
        'bg-primary/10'
      )}
    >
      <CircleNotchIcon
        className="size-4.5 animate-spin text-primary"
        weight="bold"
      />
    </span>
  )
};

const TOAST_CLASS_NAMES = {
  toast:
    '!flex-row !items-center !justify-between !gap-2 !py-3 !px-3 !cursor-pointer',
  icon: '!size-8 !m-0 !shrink-0 !items-center !justify-center',
  content: '!flex-1 !min-w-0',
  title: '!font-medium !text-text-primary !leading-5 !break-words',
  description: '!text-text-secondary !leading-5 !break-words',
  actionButton:
    '!shrink-0 !px-3 !py-1.5 !text-xs !font-medium !rounded-lg !bg-secondary !text-secondary-foreground hover:!bg-secondary-hover active:!bg-secondary-active !border !border-secondary !transition-colors !cursor-pointer !h-auto !self-center',
  cancelButton: '!hidden',
  closeButton: '!hidden'
};

const TOAST_STYLE = {
  '--normal-bg': 'var(--background-base)',
  '--normal-text': 'var(--text-primary)',
  '--normal-border': 'var(--border-default)',
  '--border-radius': 'var(--radius-xl)',
  fontFamily: 'inherit',
  zIndex: DEFAULT_TOASTER_Z_INDEX
} as React.CSSProperties;

function resolveDefaultToastPosition(
  direction: TextDirection,
  isCompactViewport: boolean
): NonNullable<ToasterProps['position']> {
  if (isCompactViewport) {
    return 'bottom-center';
  }

  return direction === 'rtl' ? 'bottom-right' : 'bottom-left';
}

function withDialogToasterId<T extends { toasterId?: string } | undefined>(
  data: T
) {
  const activeToastLayerId = useDialogsStore.getState().activeToastLayerId;

  if (data?.toasterId || !activeToastLayerId) {
    return data;
  }

  return {
    ...data,
    toasterId: activeToastLayerId
  } as T;
}

function bindToastApi(
  mapData: (data?: ExternalToast) => ExternalToast | undefined
): typeof sonnerToast {
  const bound = ((
    message: Parameters<typeof sonnerToast>[0],
    data?: ExternalToast
  ) => sonnerToast(message, mapData(data))) as typeof sonnerToast;

  for (const method of TOAST_LAYER_METHODS) {
    bound[method] = ((...args: never[]) => {
      const lastIndex = args.length - 1;
      const maybeData = args[lastIndex];

      if (
        maybeData &&
        typeof maybeData === 'object' &&
        !Array.isArray(maybeData)
      ) {
        const nextArgs = [...args] as unknown[];
        nextArgs[lastIndex] = mapData(maybeData as ExternalToast);

        return sonnerToast[method](...(nextArgs as never));
      }

      return sonnerToast[method](...args);
    }) as (typeof sonnerToast)[typeof method];
  }

  bound.dismiss = sonnerToast.dismiss;
  bound.getHistory = sonnerToast.getHistory;
  bound.getToasts = sonnerToast.getToasts;

  return bound;
}

type RoutedToast = typeof sonnerToast & {
  defaultLayer: typeof sonnerToast;
};

const defaultLayerToast = bindToastApi((data) => data);
const routedToast = bindToastApi(withDialogToasterId) as RoutedToast;

routedToast.defaultLayer = defaultLayerToast;

export const toast = routedToast;

function isActiveToast(
  currentToast: ToastT | ToastToDismiss
): currentToast is ToastT {
  return !('dismiss' in currentToast);
}

function resolveToastContent(
  content: ToastT['title'] | ToastT['description']
): React.ReactNode {
  return typeof content === 'function' ? content() : content;
}

function buildDefaultLayerToastData(currentToast: ToastT): ExternalToast {
  return {
    id: currentToast.id,
    description: resolveToastContent(currentToast.description),
    icon: currentToast.icon,
    richColors: currentToast.richColors,
    invert: currentToast.invert,
    closeButton: currentToast.closeButton,
    dismissible: currentToast.dismissible,
    duration: currentToast.duration,
    action: currentToast.action,
    cancel: currentToast.cancel,
    onDismiss: currentToast.onDismiss,
    onAutoClose: currentToast.onAutoClose,
    cancelButtonStyle: currentToast.cancelButtonStyle,
    actionButtonStyle: currentToast.actionButtonStyle,
    style: currentToast.style,
    unstyled: currentToast.unstyled,
    className: currentToast.className,
    classNames: currentToast.classNames,
    descriptionClassName: currentToast.descriptionClassName,
    position: currentToast.position,
    testId: currentToast.testId,
    toasterId: undefined
  };
}

const DEFAULT_LAYER_TOAST_BY_TYPE = {
  success: sonnerToast.success,
  info: sonnerToast.info,
  warning: sonnerToast.warning,
  error: sonnerToast.error,
  loading: sonnerToast.loading
} satisfies Record<
  ToastType,
  (message: React.ReactNode, data: ExternalToast) => void
>;

function moveToastToDefaultLayer(currentToast: ToastT) {
  const message = resolveToastContent(currentToast.title);
  const data = buildDefaultLayerToastData(currentToast);
  const toastType = currentToast.type;

  if (toastType && toastType in DEFAULT_LAYER_TOAST_BY_TYPE) {
    DEFAULT_LAYER_TOAST_BY_TYPE[
      toastType as keyof typeof DEFAULT_LAYER_TOAST_BY_TYPE
    ](message, data);

    return;
  }

  sonnerToast(message, data);
}

function moveToastsFromLayerToDefault(toasterId: string) {
  for (const currentToast of sonnerToast.getToasts()) {
    if (!isActiveToast(currentToast) || currentToast.toasterId !== toasterId) {
      continue;
    }

    moveToastToDefaultLayer(currentToast);
  }
}

export function DialogLayerToaster() {
  const activeToastLayerId = useDialogsStore(
    (state) => state.activeToastLayerId
  );
  const previousToastLayerIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const previousToastLayerId = previousToastLayerIdRef.current;

    if (
      previousToastLayerId &&
      previousToastLayerId.startsWith(DIALOG_TOASTER_ID_PREFIX) &&
      previousToastLayerId !== activeToastLayerId
    ) {
      moveToastsFromLayerToDefault(previousToastLayerId);
    }

    previousToastLayerIdRef.current = activeToastLayerId;
  }, [activeToastLayerId]);

  if (!activeToastLayerId) {
    return null;
  }

  return <Toaster id={activeToastLayerId} />;
}

function getToastPosition(
  toasterElement: HTMLElement
): NonNullable<ToasterProps['position']> | null {
  const xPosition = toasterElement.dataset.xPosition;
  const yPosition = toasterElement.dataset.yPosition;

  if (!xPosition || !yPosition) {
    return null;
  }

  return `${yPosition}-${xPosition}` as NonNullable<ToasterProps['position']>;
}

function isInteractiveToastElement(target: HTMLElement) {
  return !!target.closest(INTERACTIVE_TOAST_ELEMENT_SELECTOR);
}

export function Toaster(props: ToasterProps) {
  const direction = useDirection();
  const breakpoint = useBreakpoint();
  const { toasts } = useSonner();
  const toastIcons = React.useMemo(() => createToastIcons(), []);

  const position = resolveDefaultToastPosition(
    direction,
    breakpoint.isBelow('xl')
  );
  const resolvedPosition = props.position ?? position;

  const visibleToasts = React.useMemo(() => {
    if (props.id) {
      return toasts.filter(
        (currentToast) => currentToast.toasterId === props.id
      );
    }

    return toasts.filter((currentToast) => !currentToast.toasterId);
  }, [props.id, toasts]);

  React.useEffect(() => {
    function handleToastClick(event: MouseEvent) {
      if (!(event.target instanceof HTMLElement)) {
        return;
      }

      if (isInteractiveToastElement(event.target)) {
        return;
      }

      const toastElement = event.target.closest<HTMLElement>(
        TOAST_ELEMENT_SELECTOR
      );
      const toasterElement = event.target.closest<HTMLElement>(
        TOASTER_ELEMENT_SELECTOR
      );

      if (!toastElement || !toasterElement) {
        return;
      }

      const clickedPosition = getToastPosition(toasterElement);

      if (!clickedPosition) {
        return;
      }

      const renderedToasts = Array.from(
        toasterElement.querySelectorAll<HTMLElement>(TOAST_ELEMENT_SELECTOR)
      );
      const toastIndex = renderedToasts.indexOf(toastElement);

      if (toastIndex === -1) {
        return;
      }

      const matchingToasts = visibleToasts.filter((currentToast) =>
        currentToast.position
          ? currentToast.position === clickedPosition
          : clickedPosition === resolvedPosition
      );
      const clickedToast = matchingToasts[toastIndex];

      if (!clickedToast || clickedToast.dismissible === false) {
        return;
      }

      toast.dismiss(clickedToast.id);
    }

    document.addEventListener('click', handleToastClick);

    return () => {
      document.removeEventListener('click', handleToastClick);
    };
  }, [resolvedPosition, visibleToasts]);

  return (
    <SonnerRoot
      theme="light"
      dir={direction}
      position={resolvedPosition}
      icons={TOAST_ICONS}
      toastOptions={{ classNames: TOAST_CLASS_NAMES }}
      style={{
        ...TOAST_STYLE,
        zIndex:
          typeof props.id === 'string' &&
          props.id.startsWith(DIALOG_TOASTER_ID_PREFIX)
            ? DIALOG_TOASTER_Z_INDEX
            : DEFAULT_TOASTER_Z_INDEX,
        ...props.style
      }}
      {...props}
    />
  );
}
