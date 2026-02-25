import type * as React from 'react';
import {
  CheckCircleIcon,
  CircleNotchIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';

const WRAPPER_BASE =
  'flex items-center justify-center size-8 rounded-lg shrink-0';

const ICON_SPRING = { type: 'spring', duration: 0.4, bounce: 0.25 } as const;

const TOAST_ICONS = {
  success: (
    <span key="toast-success" className={`${WRAPPER_BASE} bg-primary/10`}>
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_SPRING}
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
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_SPRING}
      >
        <XCircleIcon className="size-4.5 text-error" weight="duotone" />
      </motion.span>
    </span>
  ),
  warning: (
    <span key="toast-warning" className={`${WRAPPER_BASE} bg-warning/10`}>
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_SPRING}
      >
        <WarningIcon className="size-4.5 text-warning" weight="duotone" />
      </motion.span>
    </span>
  ),
  info: (
    <span key="toast-info" className={`${WRAPPER_BASE} bg-primary/10`}>
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_SPRING}
      >
        <InfoIcon className="size-4.5 text-primary" weight="duotone" />
      </motion.span>
    </span>
  ),
  loading: (
    <span key="toast-loading" className={`${WRAPPER_BASE} bg-primary/10`}>
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', duration: 0.3, bounce: 0.15 }}
      >
        <CircleNotchIcon
          className="size-4.5 animate-spin text-primary"
          weight="bold"
        />
      </motion.span>
    </span>
  )
};

const TOAST_CLASS_NAMES = {
  toast: '!flex-row !items-center !justify-between !gap-2 !py-3 !px-3',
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
  fontFamily: 'inherit'
} as React.CSSProperties;

function Toaster(props: ToasterProps) {
  const { theme = 'system' } = useTheme();
  const direction = useDirection();
  const breakpoint = useBreakpoint();

  const position = breakpoint.isBelow('xl') ? 'bottom-center' : 'bottom-right';

  return (
    <Sonner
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

export { Toaster };
