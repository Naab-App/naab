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
import { useTheme } from 'next-themes';
import {
  Toaster as SonnerRoot,
  type ToasterProps,
  toast,
  useSonner
} from 'sonner';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';

const WRAPPER_BASE =
  'flex items-center justify-center size-8 rounded-lg shrink-0';

const ICON_FROM_SCALE = 0.9;

const ICON_MOTION = { duration: 0.18, ease: [0.4, 0, 0.2, 1] as const };

const TOAST_ELEMENT_SELECTOR = '[data-sonner-toast]';

const TOASTER_ELEMENT_SELECTOR = '[data-sonner-toaster]';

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

const TOAST_ICONS = {
  success: (
    <span key="toast-success" className={`${WRAPPER_BASE} bg-primary/10`}>
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: ICON_FROM_SCALE }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_MOTION}
      >
        <CheckCircleIcon className="size-4.5 text-primary" weight="duotone" />
      </motion.span>
    </span>
  ),
  error: (
    <span
      key="toast-error"
      className={`${WRAPPER_BASE} bg-error/10 self-start`}
    >
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: ICON_FROM_SCALE }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_MOTION}
      >
        <XCircleIcon className="size-4.5 text-error" weight="duotone" />
      </motion.span>
    </span>
  ),
  warning: (
    <span key="toast-warning" className={`${WRAPPER_BASE} bg-warning/10`}>
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: ICON_FROM_SCALE }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_MOTION}
      >
        <WarningIcon className="size-4.5 text-warning" weight="duotone" />
      </motion.span>
    </span>
  ),
  info: (
    <span key="toast-info" className={`${WRAPPER_BASE} bg-primary/10`}>
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: ICON_FROM_SCALE }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_MOTION}
      >
        <InfoIcon className="size-4.5 text-primary" weight="duotone" />
      </motion.span>
    </span>
  ),
  loading: (
    <span
      key="toast-loading"
      className={`sonner-loading-icon-slot ${WRAPPER_BASE} bg-primary/10`}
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
  zIndex: 45
} as React.CSSProperties;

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
  return Boolean(target.closest(INTERACTIVE_TOAST_ELEMENT_SELECTOR));
}

export function Toaster(props: ToasterProps) {
  const { theme = 'system' } = useTheme();
  const direction = useDirection();
  const breakpoint = useBreakpoint();
  const { toasts } = useSonner();

  const position = breakpoint.isBelow('xl') ? 'bottom-center' : 'bottom-right';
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
      theme={theme as ToasterProps['theme']}
      dir={direction}
      position={position}
      icons={TOAST_ICONS}
      toastOptions={{ classNames: TOAST_CLASS_NAMES }}
      style={TOAST_STYLE}
      {...props}
    />
  );
}
